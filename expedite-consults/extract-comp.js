const fs = require('fs');
const d = fs.readFileSync('live_chunk.js', 'utf8');

// Find where NotificationsView is defined
const fIdx = d.indexOf('Select Challenge:');
console.log('Select Challenge at:', fIdx);

// Look around fIdx - 3000 to fIdx + 3000
const snippet = d.substring(fIdx - 1500, fIdx + 2000);
fs.writeFileSync('notifications_view_compiled.js', snippet);
console.log('Saved snippet to notifications_view_compiled.js');
