const { MongoClient } = require('mongodb');

async function fixUserTypesDirect() {
  const uri = process.env.DATABASE_URL || 'mongodb://localhost:27017/akkukachasma';
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db();
    const userCollection = db.collection('User');

    // First, let's see what types exist
    console.log('Checking current user types...');
    const users = await userCollection.find({}).toArray();
    
    console.log('\nAll users and their types:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (${user.name}) - Type: ${user.type || 'null'} - Created: ${user.created_at}`);
    });

    // Count by type
    const customerCount = await userCollection.countDocuments({ type: 'customer' });
    const adminCount = await userCollection.countDocuments({ type: 'admin' });
    const staffCount = await userCollection.countDocuments({ type: 'staff' });
    const nullTypeCount = await userCollection.countDocuments({ type: null });
    const otherCount = await userCollection.countDocuments({ 
      type: { $nin: ['customer', 'admin', 'staff', null] } 
    });

    console.log('\nCurrent user type distribution:');
    console.log(`- Customer: ${customerCount}`);
    console.log(`- Admin: ${adminCount}`);
    console.log(`- Staff: ${staffCount}`);
    console.log(`- Null type: ${nullTypeCount}`);
    console.log(`- Other: ${otherCount}`);

    // Fix the types
    console.log('\nFixing user types...');
    
    // Update staff to customer
    if (staffCount > 0) {
      const staffUpdate = await userCollection.updateMany(
        { type: 'staff' },
        { $set: { type: 'customer' } }
      );
      console.log(`Updated ${staffUpdate.modifiedCount} staff users to customer`);
    }

    // Update null types to customer
    if (nullTypeCount > 0) {
      const nullUpdate = await userCollection.updateMany(
        { type: null },
        { $set: { type: 'customer' } }
      );
      console.log(`Updated ${nullUpdate.modifiedCount} null type users to customer`);
    }

    // Update any other invalid types to customer
    if (otherCount > 0) {
      const otherUpdate = await userCollection.updateMany(
        { type: { $nin: ['customer', 'admin'] } },
        { $set: { type: 'customer' } }
      );
      console.log(`Updated ${otherUpdate.modifiedCount} other type users to customer`);
    }

    // Verify the fix
    console.log('\nVerifying fix...');
    const finalCustomerCount = await userCollection.countDocuments({ type: 'customer' });
    const finalAdminCount = await userCollection.countDocuments({ type: 'admin' });
    const finalNullTypeCount = await userCollection.countDocuments({ type: null });

    console.log('\nFinal user type distribution:');
    console.log(`- Customer: ${finalCustomerCount}`);
    console.log(`- Admin: ${finalAdminCount}`);
    console.log(`- Null type: ${finalNullTypeCount}`);

    // Show updated users
    const updatedUsers = await userCollection.find({}).toArray();
    console.log('\nUsers after fix:');
    updatedUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (${user.name}) - Type: ${user.type || 'null'}`);
    });

  } catch (error) {
    console.error('Error fixing user types:', error);
  } finally {
    await client.close();
    console.log('Disconnected from MongoDB');
  }
}

fixUserTypesDirect(); 