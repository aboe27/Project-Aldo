fetch('http://localhost:3000/api/purchases')
  .then(res => res.json())
  .then(data => console.log(JSON.stringify(data)))
  .catch(err => console.error(err));
