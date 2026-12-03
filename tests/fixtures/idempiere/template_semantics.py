"""Compile and EXECUTE the actual rendered templates with Java17 API test doubles.
This checks template semantics only, NOT real DS/OSGi/iDempiere13 certification.
No network, database, JUnit engine or customer data.
"""
from pathlib import Path
import tempfile,subprocess,json
root=Path(__file__).resolve().parents[3]
with tempfile.TemporaryDirectory(prefix="idempiere-java-semantics-") as td:
 p=Path(td);src=p/"src";out=p/"classes";src.mkdir();out.mkdir()
 def put(path,text):
  f=src/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(text)
 fixtures={
 "org/compiere/util/CLogger.java":"""package org.compiere.util; public class CLogger { public static int errors=0; public static CLogger getCLogger(Class<?> c){return new CLogger();} public void log(java.util.logging.Level l,String m,Throwable t){errors++;} }""",
 "org/osgi/framework/FrameworkListener.java":"package org.osgi.framework; public interface FrameworkListener { void frameworkEvent(FrameworkEvent e); }",
 "org/osgi/framework/BundleContext.java":"package org.osgi.framework; public interface BundleContext { void addFrameworkListener(FrameworkListener l); void removeFrameworkListener(FrameworkListener l); }",
 "org/osgi/framework/FrameworkEvent.java":"package org.osgi.framework; public class FrameworkEvent { public static final int ERROR=2,STARTLEVEL_CHANGED=8; private final int type; public FrameworkEvent(int t){type=t;} public int getType(){return type;} public Throwable getThrowable(){return new RuntimeException(\"synthetic\");} }",
 "org/junit/jupiter/api/Test.java":"package org.junit.jupiter.api; public @interface Test {}",
 "org/junit/jupiter/api/Assertions.java":"""package org.junit.jupiter.api; public class Assertions { public static void assertNotNull(Object x,String m){if(x==null)throw new AssertionError(m);} public static void assertEquals(int a,int b,String m){if(a!=b)throw new AssertionError(m);} }""",
 "org/idempiere/test/DictionaryIDs.java":"package org.idempiere.test; public class DictionaryIDs { public enum C_BPartner {JOE_BLOCK;public final int id=118;} }",
 "org/idempiere/test/AbstractTestCase.java":"package org.idempiere.test; public class AbstractTestCase {public static boolean missingTrx=false; public Object getCtx(){return new Object();} public int getAD_Client_ID(){return 11;} public String getTrxName(){return missingTrx?null:\"synthetic-trx\";} }",
 "org/compiere/model/MBPartner.java":"package org.compiere.model; public class MBPartner {public static int client=11; public static MBPartner get(Object ctx,int id){return new MBPartner();} public int getAD_Client_ID(){return client;} }"
 }
 for annotation in ["Activate","Deactivate","Component"]:
  fixtures["org/osgi/service/component/annotations/"+annotation+".java"]="package org.osgi.service.component.annotations; public @interface "+annotation+" {boolean immediate() default false;}"
 for path,text in fixtures.items():put(path,text)
 for skill,filename,classname in [
 ("idempiere-osgi-framework-listener","MyFrameworkListenerComponent.java.template","Listener"),
 ("idempiere-integration-test","MyTestCase.java.template","ContextSmoke")]:
  text=(root/"skills"/skill/"assets"/filename).read_text()
  for key,value in {"package":"fixture","componentClassName":classname,"testClassName":classname,"testMethodName":"checkContext"}.items():
   text=text.replace("$"+"{"+key+"}",value)
  put("fixture/"+classname+".java",text)
 put("fixture/Run.java",r"""package fixture;
import java.util.concurrent.atomic.AtomicInteger;
import org.osgi.framework.*;
public class Run {
 static void check(boolean value,String why){if(!value)throw new AssertionError(why);}
 static void await(java.util.function.BooleanSupplier predicate) throws Exception {long end=System.currentTimeMillis()+2000;while(!predicate.getAsBoolean()&&System.currentTimeMillis()<end)Thread.sleep(5);check(predicate.getAsBoolean(),"timeout");}
 static class Context implements BundleContext {FrameworkListener listener;int added,removed;public void addFrameworkListener(FrameworkListener l){listener=l;added++;}public void removeFrameworkListener(FrameworkListener l){check(listener==l,"remove same listener");listener=null;removed++;}}
 static class Probe extends Listener {volatile boolean ready;final AtomicInteger calls=new AtomicInteger();boolean fail;protected long pollMillis(){return 10;}protected boolean isReady(){return ready;}protected void runOnce(){calls.incrementAndGet();if(fail)throw new RuntimeException("fixture");}}
 public static void main(String[] args)throws Exception {
  Context ctx=new Context();Probe probe=new Probe();probe.activate(ctx);Thread.sleep(35);check(probe.calls.get()==0,"false readiness must not run");
  probe.frameworkEvent(new FrameworkEvent(FrameworkEvent.STARTLEVEL_CHANGED));Thread.sleep(20);check(probe.calls.get()==0,"events cannot override readiness");
  probe.ready=true;await(()->probe.calls.get()==1);for(int i=0;i<20;i++)probe.frameworkEvent(new FrameworkEvent(FrameworkEvent.STARTLEVEL_CHANGED));Thread.sleep(35);check(probe.calls.get()==1,"once per activation");
  probe.frameworkEvent(new FrameworkEvent(FrameworkEvent.ERROR));check(org.compiere.util.CLogger.errors==1,"error logged");
  probe.deactivate(ctx);check(ctx.removed==1,"listener removed");Thread.sleep(25);check(probe.calls.get()==1,"no post deactivation work");
  probe.activate(ctx);await(()->probe.calls.get()==2);probe.deactivate(ctx);check(ctx.added==2&&ctx.removed==2,"reactivation scope");
  Probe late=new Probe();late.ready=true;Context lateCtx=new Context();late.activate(lateCtx);await(()->late.calls.get()==1);late.deactivate(lateCtx);
  Probe failing=new Probe();failing.ready=true;failing.fail=true;Context failureCtx=new Context();failing.activate(failureCtx);await(()->failing.calls.get()==1);Thread.sleep(40);check(failing.calls.get()==1,"ambiguous work never auto retries");failing.deactivate(failureCtx);
  ContextSmoke smoke=new ContextSmoke();smoke.checkContext();
  org.compiere.model.MBPartner.client=12;boolean rejected=false;try{smoke.checkContext();}catch(AssertionError e){rejected=true;}check(rejected,"wrong tenant must fail");org.compiere.model.MBPartner.client=11;
  org.idempiere.test.AbstractTestCase.missingTrx=true;rejected=false;try{smoke.checkContext();}catch(AssertionError e){rejected=true;}check(rejected,"missing transaction must fail");
  System.out.println("template assertions passed: readiness false/event/late/repeated/error/deactivate/reactivate/failure; tenant/trx negatives");
 }
}""")
 sources=[str(f) for f in src.rglob("*.java")]
 build=subprocess.run(["javac","--release","17","-d",str(out),*sources],capture_output=True,text=True)
 if build.returncode:raise RuntimeError(build.stderr)
 run=subprocess.run(["java","-cp",str(out),"fixture.Run"],capture_output=True,text=True,timeout=15)
 if run.returncode:raise RuntimeError(run.stderr)
 print(json.dumps({"status":"passed","javac_release":17,"compiled_sources":len(sources),"semantic_assertions":12,"stdout":run.stdout.strip(),"runtime":"Java17 with explicit OSGi/core/JUnit API test doubles","real_osgi_ds_or_erp":False}))
