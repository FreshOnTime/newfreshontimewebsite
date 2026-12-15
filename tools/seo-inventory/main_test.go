package main
import("strings";"testing")
func xmlDoc(loc ...string) string {var b strings.Builder;b.WriteString(`<urlset xmlns="`+namespace+`">`);for _,v:=range loc{b.WriteString(`<url><loc>`+v+`</loc></url>`)};b.WriteString(`</urlset>`);return b.String()}
func TestInventory(t *testing.T){r,e:=inspect(strings.NewReader(xmlDoc("https://www.freshpick.lk/","https://www.freshpick.lk/food-atlas/kottu","https://www.freshpick.lk/guides")),"https://www.freshpick.lk");if e!=nil||len(r.Issues)!=0||r.Unique!=3||r.Clusters["food-atlas"]!=1{t.Fatalf("%+v %v",r,e)}}
func TestInvalidURLs(t *testing.T){r,e:=inspect(strings.NewReader(xmlDoc("https://www.freshpick.lk/","https://www.freshpick.lk","https://other.example/","https://www.freshpick.lk/admin/secret","https://www.freshpick.lk/guides?x=1","https://www.freshpick.lk/guides/%2e%2e/x")),"https://www.freshpick.lk");if e!=nil||len(r.Issues)!=5||r.Unique!=1{t.Fatalf("%+v %v",r,e)}}
func TestMalformed(t *testing.T){for _,s:=range []string{"<urlset>","<sitemapindex/>","<urlset/>",xmlDoc()}{if _,e:=inspect(strings.NewReader(s),"https://www.freshpick.lk");e==nil{t.Fatalf("accepted %s",s)}}}
func TestUnsafeOrigin(t *testing.T){if _,e:=inspect(strings.NewReader(xmlDoc("https://www.freshpick.lk/")),"http://example.com");e==nil{t.Fatal("accepted HTTP origin")}}
