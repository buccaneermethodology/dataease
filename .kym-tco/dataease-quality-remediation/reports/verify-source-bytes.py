"""只核本次冻结来源字节，不执行业务或宣称能力通过。"""
from pathlib import Path
import hashlib,json
root=Path.cwd()
m=json.loads((root/".kym-tco/dataease-quality-remediation/source-inputs.json").read_text())
count=0
for item in m["inputs"]:
 for r in item["source"]["refs"]:
  p=root/r["path"]
  if "sha256:"+hashlib.sha256(p.read_bytes()).hexdigest()!=r["byte_digest"]:
   raise SystemExit("source drift: "+r["path"])
  count+=1
print(json.dumps({"check":"source_byte_integrity_only","paths":count,"product_execution":False,"capability_validation":False}))
