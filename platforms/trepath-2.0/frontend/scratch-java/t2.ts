import { analyzeJavaDataflow } from '../src/javaDataflow.js'
const code = `
public class T extends HttpServlet {
  public void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
    String bar;
    int num = 86;
    if ((7 * 42) - num > 200) bar = "x";
    else bar = "y";
    double value = java.lang.Math.random();
    String k = Double.toString(value).substring(2);
  }
}`
const r = analyzeJavaDataflow('T.java', code)
console.log(JSON.stringify(r.findings.map(f=>f.cwe_id+'@'+f.line_number)))
