# 🚀 Quick Setup Guide - MediCore EMR

## Installation Steps

### 1. Backend Setup (5 minutes)

```bash
# Install Python dependencies
pip install -r requirements_lab_search.txt

# The backend is already configured in lab_search_app.py
# Just ensure your .env file has Elasticsearch credentials

# Start the Flask server
python lab_search_app.py
```

Backend will run on: **http://localhost:5000**

### 2. Frontend Setup (5 minutes)

```bash
# Navigate to frontend folder
cd frontend

# Install Node.js dependencies (one-time)
npm install

# Start development server
npm run dev
```

Frontend will run on: **http://localhost:5173**

## 3. Verify Everything Works

### Check Backend:
```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "running",
  "elasticsearch": "connected",
  "documents_indexed": 150000,
  "index": "lab-results"
}
```

### Check Frontend:
1. Open browser: `http://localhost:5173`
2. You should see the MediCore EMR interface
3. Click on "Dashboard" in sidebar or "Start Searching" button

## 4. Test the Application

1. Navigate to Dashboard (`http://localhost:5173/dashboard`)
2. Enter a UHID in the search bar (try existing UHIDs from your database)
3. Click "Search"
4. View results in the table
5. Try advanced filters
6. Export results to CSV

## Troubleshooting

### Backend won't start?
- Check Elasticsearch is running
- Verify `.env` file has correct credentials
- Check port 5000 is not in use

### Frontend won't start?
- Run `npm install` again
- Check port 5173 is not in use
- Clear npm cache: `npm cache clean --force`

### No search results?
- Check Elasticsearch has data: `GET http://localhost:5000/health`
- Verify UHID exists in your database
- Try wildcard search: `*1234*`

## Next Steps

- **Read the docs**: Check `API_DOCUMENTATION.md` and `FRONTEND_GUIDE.md`
- **Explore features**: Try all search filters
- **Test export**: Download CSV of results
- **Check other pages**: Patient Demographics, MRI, CT Scan (coming soon placeholders)

## Environment Variables

### Backend (`.env`):
```env
FLASK_SECRET_KEY=your-secret-key
FLASK_DEBUG=True
ELASTIC_HOST=https://172.17.88.216:9200
ELASTIC_USERNAME=elastic
ELASTIC_PASSWORD=your-password
```

### Frontend (`.env.development`):
```env
VITE_API_URL=http://localhost:5000
```

---

**Setup Time**: ~10 minutes  
**Ready to use**: ✅

For detailed documentation, see:
- `API_DOCUMENTATION.md` - Complete API reference
- `FRONTEND_GUIDE.md` - Frontend development guide
- `PROJECT_README.md` - Project overview
