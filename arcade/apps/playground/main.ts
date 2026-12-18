const query=new URLSearchParams(location.search)
if(query.has('showroom'))await import('./showroom')
else await import('./motorway')
export {}
