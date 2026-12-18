const query=new URLSearchParams(location.search)
if(query.has('play'))await import('./play')
else if(query.has('monitor'))await import('./monitor')
else if(query.has('showroom'))await import('./showroom')
else await import('./motorway')
export {}
