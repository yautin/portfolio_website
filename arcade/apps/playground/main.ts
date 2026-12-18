const query=new URLSearchParams(location.search)
if(query.has('play')||query.has('menu'))await import('./play')
else if(query.has('monitor'))await import('./monitor')
else if(query.has('showroom'))await import('./showroom')
else if(query.has('ll'))await import('./rooftop')
else await import('./motorway')
export {}
