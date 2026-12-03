from pathlib import Path
import tempfile,subprocess,json
root=Path(__file__).resolve().parents[3]
dependency=subprocess.run(["python3",str(root/"scripts/idempiere-test-deps.py"),"--path","freemarker"],capture_output=True,text=True)
if dependency.returncode:
 print(dependency.stdout,end="")
 raise SystemExit(dependency.returncode)
jar=Path(dependency.stdout.strip())
with tempfile.TemporaryDirectory(prefix="idempiere-ftl-") as td:
 p=Path(td);source=p/"Render.java"
 source.write_text(r"""import freemarker.template.*;
import freemarker.core.HTMLOutputFormat;
import java.util.*;import java.io.*;import java.nio.file.*;import java.math.*;
public class Render {
 static Configuration cfg;
 static Template template;
 static void check(boolean ok,String why){if(!ok)throw new AssertionError(why);}
 static String render(List<Map<String,Object>> rows)throws Exception{
  Map<String,Object> data=new HashMap<>();data.put("rows",rows);data.put("count",rows.size());data.put("ctx",Map.of("client_name","Synthetic","now",new java.util.Date(0)));
  StringWriter out=new StringWriter();template.process(data,out);return out.toString();
 }
 public static void main(String[] args)throws Exception{
  cfg=new Configuration(Configuration.VERSION_2_3_34);cfg.setLocale(Locale.US);cfg.setOutputFormat(HTMLOutputFormat.INSTANCE);cfg.setAutoEscapingPolicy(Configuration.ENABLE_IF_SUPPORTED_AUTO_ESCAPING_POLICY);
  cfg.setTemplateExceptionHandler(TemplateExceptionHandler.RETHROW_HANDLER);cfg.setLogTemplateExceptions(false);
  template=new Template("fixture.ftlh",Files.readString(Path.of(args[0])),cfg);
  String empty=render(List.of());check(empty.contains("No records"),"empty fixture");check(!empty.contains("<table>"),"empty no table");
  Map<String,Object> one=Map.of("DocumentNo","<script>alert(1)</script>","C_BPartner_ID",Map.of("display","A&B"),"GrandTotal",new BigDecimal("1234.50"));
  Map<String,Object> two=Map.of("DocumentNo","T2","GrandTotal",new BigDecimal("-34.50"));
  String html=render(List.of(one,two));check(html.contains("1,200.00"),"sum exact");check(html.contains("&lt;script&gt;"),"HTML escaping");check(!html.contains("<script>"),"no active script");check(html.contains("A&amp;B"),"foreign-key display escaped");
  String missing=render(List.of(Map.of("DocumentNo","Missing")));check(missing.contains("0.00"),"missing optional total");
  boolean failed=false;try{render(List.of(Map.of("GrandTotal","not-a-number")));}catch(TemplateException e){failed=true;}check(failed,"invalid numeric data must fail explicitly");
  System.out.println("{\"status\":\"passed\",\"cases\":4,\"library\":\"FreeMarker2.3.34\",\"erp_renderer_executed\":false,\"assertions\":9}");
 }
}""")
 build=subprocess.run(["javac","--release","17","-cp",str(jar),str(source)],capture_output=True,text=True)
 if build.returncode:raise RuntimeError(build.stderr)
 run=subprocess.run(["java","-cp",str(p)+":"+str(jar),"Render",str(root/"skills/idempiere-freemarker-print-template/assets/example-list-template.ftlh")],capture_output=True,text=True)
 if run.returncode:raise RuntimeError(run.stderr)
 print(run.stdout.strip())
