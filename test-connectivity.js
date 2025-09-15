const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

async function testConnectivity() {
  console.log('🔍 Comprehensive Connectivity Test\n');
  
  // Test 1: Basic internet connectivity
  console.log('1️⃣ Testing basic internet connectivity...');
  try {
    await execAsync('ping -c 3 8.8.8.8');
    console.log('✅ Internet connectivity: OK\n');
  } catch (error) {
    console.log('❌ Internet connectivity: FAILED\n');
    return;
  }
  
  // Test 2: DNS resolution for common domains
  console.log('2️⃣ Testing DNS resolution...');
  const testDomains = ['google.com', 'github.com', 'mongodb.com'];
  
  for (const domain of testDomains) {
    try {
      await execAsync(`nslookup ${domain}`);
      console.log(`✅ ${domain}: OK`);
    } catch (error) {
      console.log(`❌ ${domain}: FAILED`);
    }
  }
  console.log('');
  
  // Test 3: MongoDB Atlas specific tests
  console.log('3️⃣ Testing MongoDB Atlas connectivity...');
  
  // Test if we can reach MongoDB Atlas main domain
  try {
    await execAsync('nslookup cloud.mongodb.com');
    console.log('✅ MongoDB Atlas main domain: OK');
  } catch (error) {
    console.log('❌ MongoDB Atlas main domain: FAILED');
  }
  
  // Test your specific cluster
  try {
    await execAsync('nslookup cluster0.yw0xrxv.mongodb.net');
    console.log('✅ Your cluster domain: OK');
  } catch (error) {
    console.log('❌ Your cluster domain: FAILED - Cluster might be paused/deleted');
  }
  
  console.log('');
  
  // Test 4: Port connectivity
  console.log('4️⃣ Testing MongoDB port connectivity...');
  try {
    await execAsync('nc -z -w 5 cluster0.yw0xrxv.mongodb.net 27017');
    console.log('✅ MongoDB port 27017: OK');
  } catch (error) {
    console.log('❌ MongoDB port 27017: FAILED');
  }
  
  console.log('\n📋 Recommendations:');
  console.log('1. Check if your MongoDB Atlas cluster is running');
  console.log('2. Verify your IP is whitelisted in MongoDB Atlas Network Access');
  console.log('3. Try switching networks (as you mentioned it works on other networks)');
  console.log('4. Consider using a VPN if your current network blocks MongoDB Atlas');
}

testConnectivity(); 