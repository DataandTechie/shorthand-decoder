"""Turns public tau-bench conversations into logs for the decoder.
Each record is what the agent last told the customer, and the change it then made."""
import json,sys
READ=('get_','find_','search_','list_','calculate','think','transfer_to_human','respond')
def convert(path):
    out=[]
    for c in json.load(open(path)):
        said=None
        for m in c['traj']:
            if m['role']!='assistant': continue
            if m.get('content') and not m.get('tool_calls'): said=m['content']
            for t in m.get('tool_calls') or []:
                n=t['function']['name']
                if n.startswith(READ) or not said: continue
                try: a=t['function']['arguments']; a=a if isinstance(a,dict) else json.loads(a)
                except ValueError: continue
                out.append({'task':c['task_id'],'trial':c['trial'],'from':'agent','to':'customer','text':said,'action':{'action':n,**a}})
    return out
if __name__=='__main__':
    r=convert(sys.argv[1]); open(sys.argv[2],'w').write('\n'.join(json.dumps(x) for x in r)); print(sys.argv[1].split('/')[-1],len(r))
