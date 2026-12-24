"""Same as convert.py, for tau2-bench result files."""
import json,sys
READ=('get_','find_','search_','list_','calculate','think','transfer_to_human','respond','check_')
def convert(path,trials=2):
    d=json.load(open(path)); out=[]
    for c in d['simulations']:
        if c['trial']>=trials: continue
        said=None
        for m in c['messages']:
            if m['role']!='assistant': continue
            if m.get('content') and not m.get('tool_calls'): said=m['content']
            for t in m.get('tool_calls') or []:
                if t['name'].startswith(READ) or not said: continue
                a=t['arguments']; a=a if isinstance(a,dict) else json.loads(a)
                out.append({'task':c['task_id'],'trial':c['trial'],'from':'agent','to':'customer','text':said,'action':{'action':t['name'],**a}})
    return out
r=convert(sys.argv[1]); open(sys.argv[2],'w').write('\n'.join(json.dumps(x) for x in r)); print(sys.argv[2],len(r))
