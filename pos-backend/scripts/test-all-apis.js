const urls = [
  'http://localhost:3000/api/inventory',
  'http://localhost:3000/api/members',
  'http://localhost:3000/api/top',
  'http://localhost:3000/api/transactions',
  'http://localhost:3000/api/users',
  'http://localhost:3000/api/roles',
  'http://localhost:3000/api/finance',
  'http://localhost:3000/api/purchases',
  'http://localhost:3000/api/suppliers'
];

Promise.all(urls.map(url => fetch(url).then(r => {
  if (!r.ok) throw new Error(`HTTP error! status: ${r.status} for ${url}`);
  return r.json();
})))
  .then(() => console.log('All endpoints OK'))
  .catch(err => console.error(err));
