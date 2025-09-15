# 🚨 PRODUCTION DATABASE SECURITY GUIDE

## ⚠️ CRITICAL: Preventing Database Wipes

### **NEVER USE `prisma db push` ON PRODUCTION**

The `prisma db push` command can wipe your production database. Always use migrations instead.

## 🔒 **Safe Production Commands**

### ✅ **SAFE Commands for Production**
```bash
# Deploy migrations (SAFE)
npx prisma migrate deploy

# Generate migration files (Development only)
npx prisma migrate dev --name add_new_feature

# Reset database (Development only)
npx prisma migrate reset

# View database (Read-only)
npx prisma studio
```

### ❌ **NEVER USE on Production**
```bash
# DANGEROUS - Can wipe data
npx prisma db push

# DANGEROUS - Can wipe data
npx prisma migrate reset

# DANGEROUS - Can wipe data
npx prisma db seed
```

## 📋 **Production Deployment Checklist**

### 1. **Before Any Schema Changes**
```bash
# Always backup first
mongodump --uri="your_mongodb_connection_string"

# Create migration file
npx prisma migrate dev --name descriptive_name
```

### 2. **Deploy to Production**
```bash
# Deploy migration (SAFE)
npx prisma migrate deploy

# Verify deployment
npx prisma studio
```

### 3. **Environment Variables**
```bash
# Production
DATABASE_URL="mongodb://production_url"
NODE_ENV="production"

# Development
DATABASE_URL="mongodb://localhost:27017/akkukachasma"
NODE_ENV="development"
```

## 🛡️ **Additional Security Measures**

### 1. **Database Backups**
```bash
# Automated daily backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --uri="$DATABASE_URL" --out="/backups/akkukachasma_$DATE"
```

### 2. **Environment-Specific Scripts**
Add to `package.json`:
```json
{
  "scripts": {
    "db:push:dev": "prisma db push",
    "db:migrate:prod": "prisma migrate deploy",
    "db:backup": "mongodump --uri=\"$DATABASE_URL\"",
    "db:studio:dev": "prisma studio",
    "db:studio:prod": "DATABASE_URL=$PROD_DATABASE_URL prisma studio"
  }
}
```

### 3. **CI/CD Pipeline Safety**
```yaml
# .github/workflows/deploy.yml
- name: Deploy Database Migration
  run: |
    # Only run migrations, never push
    npx prisma migrate deploy
    # Verify deployment
    npx prisma studio --port 5555 &
```

## 🔍 **Monitoring & Alerts**

### 1. **Database Monitoring**
- Set up alerts for unusual data loss
- Monitor collection sizes
- Track migration history

### 2. **Access Control**
- Limit database access to essential personnel
- Use read-only accounts for monitoring
- Implement IP whitelisting

## 📞 **Emergency Procedures**

### If Database is Wiped:
1. **STOP** all deployments immediately
2. **RESTORE** from latest backup
3. **INVESTIGATE** root cause
4. **DOCUMENT** incident and prevention measures

### Backup Recovery:
```bash
# Restore from backup
mongorestore --uri="your_mongodb_connection_string" /path/to/backup
```

## 🎯 **Best Practices**

1. **Always test migrations in development first**
2. **Use descriptive migration names**
3. **Keep migration files in version control**
4. **Document all schema changes**
5. **Regular backup testing**
6. **Monitor migration logs**

## 📚 **Resources**

- [Prisma Migrations Guide](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [MongoDB Backup & Restore](https://docs.mongodb.com/manual/core/backups/)
- [Production Deployment Best Practices](https://www.prisma.io/docs/guides/deployment/deployment-guides)

---

**Remember: When in doubt, backup first, then proceed with caution!** 🛡️ 