// seo-inventory checks a saved sitemap without contacting external services.
package main

import (
 "encoding/json"
 "encoding/xml"
 "errors"
 "flag"
 "fmt"
 "io"
 "net/url"
 "os"
 "strings"
)

const maxXML = 16 << 20
const namespace = "http://www.sitemaps.org/schemas/sitemap/0.9"

type sitemap struct {
 XMLName xml.Name `xml:"urlset"`
 URLs []struct{ Loc string `xml:"loc"` } `xml:"url"`
}
type inventory struct {
 Total int `json:"total"`
 Unique int `json:"unique"`
 Clusters map[string]int `json:"clusters"`
 Issues []string `json:"issues"`
}
func cluster(path string) string {
 for _, p := range []string{"food-atlas", "guides", "traditions", "locations", "makers", "places", "ingredients"} {
  if path == "/"+p || strings.HasPrefix(path,"/"+p+"/") {return p}
 }
 return "other"
}
func inspect(r io.Reader, origin string) (inventory,error) {
 result:=inventory{Clusters:map[string]int{}, Issues:[]string{}}
 base,err:=url.Parse(origin)
 if err!=nil || base.Scheme!="https" || base.Host=="" || base.User!=nil || (base.Path!="" && base.Path!="/") || base.RawQuery!="" || base.Fragment!="" {return result,errors.New("expected an HTTPS origin")}
 data,err:=io.ReadAll(io.LimitReader(r,maxXML+1));if err!=nil{return result,err};if len(data)>maxXML{return result,errors.New("sitemap exceeds size limit")}
 var s sitemap
 if err=xml.Unmarshal(data,&s);err!=nil{return result,err};if s.XMLName.Space!=namespace{return result,errors.New("invalid sitemap namespace")}
 result.Total=len(s.URLs);if result.Total==0{return result,errors.New("empty sitemap")};if result.Total>50000{return result,errors.New("sitemap exceeds 50000 URLs")}
 seen:=map[string]bool{}
 for i,row:=range s.URLs {
  u,e:=url.Parse(strings.TrimSpace(row.Loc));if e!=nil || u.Scheme!=base.Scheme || u.Host!=base.Host || u.User!=nil || u.RawQuery!="" || u.ForceQuery || u.Fragment!="" || u.Opaque!="" {result.Issues=append(result.Issues,fmt.Sprintf("entry %d: invalid canonical URL",i+1));continue}
  path:=u.Path;if path==""{path="/"}
  if strings.Contains(path,"//") || strings.ContainsAny(path,"\\?#") || (path!="/" && strings.HasSuffix(path,"/")) {result.Issues=append(result.Issues,fmt.Sprintf("entry %d: invalid path",i+1));continue}
  unsafe:=false
  for _,part:=range strings.Split(path,"/"){if part=="."||part==".."{unsafe=true}}
  for _,prefix:=range []string{"/admin","/api","/auth","/checkout","/dashboard","/profile","/orders","/wishlist","/bags","/for-you","/supplier","/saved","/collections","/following","/food-passport","/requests","/claims"}{if path==prefix||strings.HasPrefix(path,prefix+"/"){unsafe=true}}
  if unsafe {result.Issues=append(result.Issues,fmt.Sprintf("entry %d: excluded or unsafe path",i+1));continue}
  if seen[path]{result.Issues=append(result.Issues,fmt.Sprintf("entry %d: duplicate canonical path",i+1));continue};seen[path]=true
  result.Clusters[cluster(path)]++
 }
 result.Unique=len(seen);return result,nil
}
func main(){
 origin:=flag.String("origin","https://www.freshpick.lk","canonical HTTPS origin")
 flag.Parse();if flag.NArg()!=1{fmt.Fprintln(os.Stderr,"usage: seo-inventory [flags] sitemap.xml");os.Exit(2)}
 f,e:=os.Open(flag.Arg(0));if e!=nil{fmt.Fprintln(os.Stderr,e);os.Exit(2)};defer f.Close()
 result,e:=inspect(f,*origin);if e!=nil{fmt.Fprintln(os.Stderr,e);os.Exit(2)}
 enc:=json.NewEncoder(os.Stdout);enc.SetIndent("","  ");if e=enc.Encode(result);e!=nil{fmt.Fprintln(os.Stderr,e);os.Exit(2)};if len(result.Issues)>0{os.Exit(1)}
}
