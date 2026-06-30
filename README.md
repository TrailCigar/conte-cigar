# Conte Cigar Admin System

Conte Cigar website and admin system.

## Local setup

```bash
npm install
cp server/data/users.example.json server/data/users.json
npm start
```

The website runs from the Express server. Set `JWT_SECRET` in production.

## Notes

- `server/data/users.json` is intentionally not committed because it contains admin account data.
- Uploaded media files live in `server/uploads/`.
- Deployment configuration files are included as provided.
