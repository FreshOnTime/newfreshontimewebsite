package main
import("strings";"testing";"time")
const csvHeader="id,kind,name,source_url,target_url,cost,status,checked_on,evidence\n"
const row="X1,editorial,Example,https://example.com/story,https://www.freshpick.lk/food-atlas,unknown,review,2026-12-15,Editorial evidence\n"
func TestRegistry(t *testing.T){p,e:=readRegistry(strings.NewReader(csvHeader+row));if e!=nil||len(p)!=1{t.Fatalf("%v %v",p,e)}}
func TestRegistryRejectsDuplicateAndPrivate(t *testing.T){for _,v:=range []string{row+row,strings.Replace(row,"/food-atlas","/admin",1),strings.Replace(row,"https://example.com","http://example.com",1),strings.Replace(row,",review,",",approved,",1)}{if _,e:=readRegistry(strings.NewReader(csvHeader+v));e==nil{t.Fatal("accepted invalid row")}}}
func TestObservation(t *testing.T){
 p,_:=readRegistry(strings.NewReader(csvHeader+row));now:=time.Date(2026,12,15,12,0,0,0,time.UTC)
 o:=Observation{ID:"X1",Source:"https://example.com/story",Final:"https://example.com/story",Status:200,ObservedAt:"2026-12-15T11:00:00Z",EvidenceRef:"capture-1",Anchors:[]Anchor{{Href:"https://www.freshpick.lk/food-atlas#dish",Rel:"nofollow",Text:"Food Atlas"},{Href:"https://www.freshpick.lk.evil.example/food-atlas"}}}
 r,e:=verify(p[0],o,now);if e!=nil||r.State!="observed"||len(r.Links)!=1||r.Links[0].Rel!="nofollow"{t.Fatalf("%+v %v",r,e)}
 o.Status=403;r,e=verify(p[0],o,now);if e!=nil||r.State!="unverified"{t.Fatal(r,e)}
 o.Status=200;o.Anchors=nil;r,e=verify(p[0],o,now);if e!=nil||r.State!="unverified"{t.Fatal(r,e)}
 o.Anchors=[]Anchor{};r,e=verify(p[0],o,now);if e!=nil||r.State!="not_observed"{t.Fatal(r,e)}
 o.Final="https://elsewhere.example/story";r,e=verify(p[0],o,now);if e!=nil||r.State!="unverified"{t.Fatal(r,e)}
}
func TestJournalistDeadlineAndRelevance(t *testing.T){
 p,_:=readRegistry(strings.NewReader(csvHeader+row));now:=time.Date(2026,12,15,12,0,0,0,time.UTC)
 r,e:=summarize(p,nil,[]Request{{"1","HARO","Sri Lankan food","2026-12-16T12:00:00Z"},{"2","HARO","Food tourism","2026-12-14T12:00:00Z"},{"3","HARO","Unrelated software","2026-12-17T12:00:00Z"}},now)
 if e!=nil||len(r.RelevantRequests)!=1||r.RelevantRequests[0].ID!="1"||r.ObservedLinks!=0{t.Fatalf("%+v %v",r,e)}
}
