const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

const dnsServers = [
  '8.8.8.8',      // Google DNS
  '1.1.1.1',      // Cloudflare DNS
  '208.67.222.222', // OpenDNS
  '9.9.9.9'       // Quad9 DNS
];

const clusterDomain = 'cluster0.yw0xrxv.mongodb.net';

async function testDNS(server) {
  try {
    const { stdout } = await execAsync(`nslookup ${clusterDomain} ${server}`);
    console.log(`✅ ${server} (${getDNSName(server)}):`);
    console.log(stdout);
    return true;
  } catch (error) {
    console.log(`❌ ${server} (${getDNSName(server)}): Failed`);
    return false;
  }
}

function getDNSName(ip) {
  const names = {
    '8.8.8.8': 'Google DNS',
    '1.1.1.1': 'Cloudflare DNS',
    '208.67.222.222': 'OpenDNS',
    '9.9.9.9': 'Quad9 DNS'
  };
  return names[ip] || 'Unknown';
}

async function testAllDNS() {
  console.log('🔍 Testing MongoDB Atlas DNS resolution with different servers...\n');
  
  for (const server of dnsServers) {
    await testDNS(server);
    console.log('---\n');
  }
}

testAllDNS(); 