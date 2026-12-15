package main

import (
 "encoding/csv"
 "encoding/json"
 "errors"
 "flag"
 "fmt"
 "io"
 "net/url"
 "os"
 "sort"
 "strings"
 "time"
)

const maxInput = 8 << 20
var header = []string{"id","kind","name","source_url","target_url","cost","status","checked_on","evidence"}
type Prospect struct { ID, Kind, Name, Source, Target, Cost, Status, CheckedOn, Evidence string }
type Anchor struct { Href string `json:"href"`; Rel string `json:"rel"`; Text string `json:"text"` }
type Observation struct {
 ID string `json:"id"`
 Source string `json:"source_url"`
 Final string `json:"final_url"`
 Status int `json:"http_status"`
 ObservedAt string `json:"observed_at"`
 EvidenceRef string `json:"evidence_ref"`
 Anchors []Anchor `json:"anchors"`
}
type Request struct {
 ID string `json:"id"`
 Source string `json:"source"`
 Topic string `json:"topic"`
 Deadline string `json:"deadline"`
}
type LinkResult struct {
 ID string `json:"id"`
 State string `json:"state"`
 Source string `json:"source_url"`
 Target string `json:"target_url"`
 ObservedAt string `json:"observed_at"`
 EvidenceRef string `json:"evidence_ref"`
 Links []Anchor `json:"links"`
}
type Summary struct {
 Prospects int `json:"prospects"`
 ByKind map[string]int `json:"by_kind"`
 ByStatus map[string]int `json:"by_status"`
 ObservationInputCount int `json:"observation_input_count"`
 UnmeasuredProspects int `json:"unmeasured_prospects"`
 ObservedLinks int `json:"observed_links"`
 LinkResults []LinkResult `json:"link_results"`
 JournalistInputCount int `json:"journalist_input_count"`
 RelevantRequests []Request `json:"relevant_requests"`
 AsOf string `json:"as_of"`
}
func oneOf(s string, values ...string) bool { for _,v:=range values {if s==v{return true}};return false }
func publicURL(s string) (*url.URL,error) {
 u,e:=url.Parse(s)
 if e!=nil || u.Scheme!="https" || u.Hostname()=="" || u.User!=nil || u.Port()!="" || u.Fragment!="" || u.Opaque!="" || !strings.Contains(u.Hostname(),".") {return nil,errors.New("expected public HTTPS URL without credentials, port or fragment")}
 return u,nil
}
func targetURL(s string) (*url.URL,error) {
 u,e:=publicURL(s)
 if e!=nil || u.Host!="www.freshpick.lk" || u.RawQuery!="" || u.ForceQuery {return nil,errors.New("expected canonical FreshPick URL")}
 p:=u.Path
 if p=="" {p="/"}
 if strings.ContainsAny(p,"\\?#")||strings.Contains(p,"//"){return nil,errors.New("unsafe target path")}
 for _,part:=range strings.Split(p,"/"){if part=="."||part==".."{return nil,errors.New("unsafe target path")}}
 for _,prefix:=range []string{"/api","/admin","/auth","/dashboard","/profile","/orders","/checkout","/collections","/supplier","/saved","/food-passport","/for-you","/following","/requests","/claims","/bags","/wishlist"} {if p==prefix||strings.HasPrefix(p,prefix+"/"){return nil,errors.New("private target")}}
 return u,nil
}
func norm(u *url.URL) string { p:=u.EscapedPath();if p==""{p="/"};q:="";if u.RawQuery!=""{q="?"+u.RawQuery};return "https://"+strings.ToLower(u.Host)+p+q }
func readRegistry(r io.Reader) ([]Prospect,error) {
 c:=csv.NewReader(r);c.FieldsPerRecord=len(header)
 h,e:=c.Read();if e!=nil||strings.Join(h,",")!=strings.Join(header,","){return nil,errors.New("invalid prospect header")}
 out:=[]Prospect{};ids:=map[string]bool{};keys:=map[string]bool{}
 for {
  v,e:=c.Read();if e==io.EOF{break};if e!=nil{return nil,e}
  for i:=range v{v[i]=strings.TrimSpace(v[i]);if v[i]==""{return nil,errors.New("empty prospect field")}}
  p:=Prospect{v[0],v[1],v[2],v[3],v[4],v[5],v[6],v[7],v[8]}
  if !oneOf(p.Kind,"directory","editorial","partnership","journalist_source","competitor","broken_link","unlinked_mention","resource_page")||!oneOf(p.Status,"research","review","rejected")||!oneOf(p.Cost,"free_basic","unknown","paid"){return nil,fmt.Errorf("invalid enum for %s",p.ID)}
  s,e:=publicURL(p.Source);if e!=nil{return nil,fmt.Errorf("%s: %w",p.ID,e)}
  t,e:=targetURL(p.Target);if e!=nil{return nil,fmt.Errorf("%s: %w",p.ID,e)}
  if strings.EqualFold(s.Hostname(),"freshpick.lk")||strings.HasSuffix(strings.ToLower(s.Hostname()),".freshpick.lk"){return nil,errors.New("source cannot be FreshPick")}
  if _,e=time.Parse("2006-01-02",p.CheckedOn);e!=nil{return nil,fmt.Errorf("invalid checked_on for %s",p.ID)}
  k:=norm(s)+"|"+norm(t)
  if ids[p.ID]||keys[k]{return nil,fmt.Errorf("duplicate opportunity %s",p.ID)}
  ids[p.ID]=true;keys[k]=true;out=append(out,p)
  if len(out)>5000{return nil,errors.New("registry limit exceeded")}
 }
 return out,nil
}
func verify(p Prospect,o Observation, now time.Time)(LinkResult,error){
 result:=LinkResult{ID:p.ID,Source:o.Source,Target:p.Target,ObservedAt:o.ObservedAt,EvidenceRef:o.EvidenceRef,Links:[]Anchor{},State:"unverified"}
 source,e:=publicURL(o.Source);if e!=nil{return result,e}
 expected,e:=publicURL(p.Source);if e!=nil{return result,e}
 if norm(source)!=norm(expected){return result,errors.New("observation source must match registry")}
 when,e:=time.Parse(time.RFC3339,o.ObservedAt)
 if e!=nil||when.After(now.Add(time.Minute))||strings.TrimSpace(o.EvidenceRef)==""||o.Status<100||o.Status>599{return result,errors.New("invalid observation timestamp, evidence or status")}
 if o.Status!=200 || o.Anchors==nil{return result,nil}
 final,e:=publicURL(o.Final);if e!=nil||norm(final)!=norm(source){return result,nil}
 target,e:=targetURL(p.Target);if e!=nil{return result,e}
 for _,a:=range o.Anchors {
  ref,e:=url.Parse(strings.TrimSpace(a.Href));if e!=nil{continue}
  dest:=final.ResolveReference(ref)
  dest.Fragment=""
  u,e:=targetURL(dest.String());if e==nil&&norm(u)==norm(target){a.Href=dest.String();result.Links=append(result.Links,a)}
 }
 result.State="not_observed"
 if len(result.Links)>0{result.State="observed"}
 return result,nil
}
func summarize(ps []Prospect, obs []Observation, requests []Request, now time.Time)(Summary,error){
 s:=Summary{Prospects:len(ps),ByKind:map[string]int{},ByStatus:map[string]int{},LinkResults:[]LinkResult{},RelevantRequests:[]Request{},ObservationInputCount:len(obs),JournalistInputCount:len(requests),AsOf:now.UTC().Format(time.RFC3339)}
 lookup:=map[string]Prospect{}
 for _,p:=range ps{lookup[p.ID]=p;s.ByKind[p.Kind]++;s.ByStatus[p.Status]++}
 latest:=map[string]LinkResult{}
 for _,o:=range obs {
  p,ok:=lookup[o.ID];if !ok{return s,fmt.Errorf("unknown observation id %s",o.ID)}
  r,e:=verify(p,o,now);if e!=nil{return s,fmt.Errorf("%s: %w",o.ID,e)}
  if old,ok:=latest[o.ID];ok{a,_:=time.Parse(time.RFC3339,old.ObservedAt);b,_:=time.Parse(time.RFC3339,r.ObservedAt);if a.Equal(b){return s,errors.New("ambiguous observation timestamps")};if a.After(b){continue}}
  latest[o.ID]=r
 }
 s.UnmeasuredProspects=len(ps)-len(latest)
 for _,r:=range latest{if r.State=="observed"{s.ObservedLinks++};s.LinkResults=append(s.LinkResults,r)}
 sort.Slice(s.LinkResults,func(i,j int)bool{return s.LinkResults[i].ID<s.LinkResults[j].ID})
 ids:=map[string]bool{}
 for _,r:=range requests {
  d,e:=time.Parse(time.RFC3339,r.Deadline)
  if e!=nil||r.ID==""||r.Source==""||r.Topic==""||ids[r.ID]{return s,errors.New("invalid or duplicate journalist request")}
  ids[r.ID]=true
  if !d.After(now){continue}
  topic:=strings.ToLower(r.Topic)
  for _,term:=range []string{"sri lanka","sri lankan","ceylon","food tourism","culinary tourism","food culture","food entrepreneurship"} {if strings.Contains(topic,term){s.RelevantRequests=append(s.RelevantRequests,r);break}}
 }
 sort.Slice(s.RelevantRequests,func(i,j int)bool{a,_:=time.Parse(time.RFC3339,s.RelevantRequests[i].Deadline);b,_:=time.Parse(time.RFC3339,s.RelevantRequests[j].Deadline);if a.Equal(b){return s.RelevantRequests[i].ID<s.RelevantRequests[j].ID};return a.Before(b)})
 return s,nil
}
func readFile(path string)([]byte,error){
 f,e:=os.Open(path);if e!=nil{return nil,e};defer f.Close()
 b,e:=io.ReadAll(io.LimitReader(f,maxInput+1));if e!=nil{return nil,e};if len(b)>maxInput{return nil,errors.New("input exceeds size limit")};return b,nil
}
func run(registry,evidence,journalists string, now time.Time,w io.Writer)error{
 b,e:=readFile(registry);if e!=nil{return e};ps,e:=readRegistry(strings.NewReader(string(b)));if e!=nil{return e}
 var obs []Observation;var req []Request
 if evidence!=""{b,e=readFile(evidence);if e!=nil{return e};if e=json.Unmarshal(b,&obs);e!=nil{return e}}
 if journalists!=""{b,e=readFile(journalists);if e!=nil{return e};if e=json.Unmarshal(b,&req);e!=nil{return e}}
 s,e:=summarize(ps,obs,req,now);if e!=nil{return e}
 enc:=json.NewEncoder(w);enc.SetIndent("","  ");return enc.Encode(s)
}
func main(){
 registry:=flag.String("registry","../../seo/backlink-opportunities.csv","prospect CSV")
 evidence:=flag.String("evidence","","optional authorized observation JSON")
 journalists:=flag.String("journalists","","optional authorized journalist request JSON")
 flag.Parse()
 if e:=run(*registry,*evidence,*journalists,time.Now(),os.Stdout);e!=nil{fmt.Fprintln(os.Stderr,e);os.Exit(1)}
}
