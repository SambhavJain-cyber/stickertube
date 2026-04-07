const r = require('./routes/authRoutes');
console.log('authRoutes:', typeof r);
if (r && r.stack) {
  r.stack.forEach((s,i)=>{
    if (s.route) console.log(i, s.route.path, Object.keys(s.route.methods));
    else console.log(i, s.name || s.handle, 'no route');
  });
} else {
  console.log('No stack found on router');
}
