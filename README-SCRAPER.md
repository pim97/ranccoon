# Ranccoon Scraper

A Node.js script to scrape data from ranccoon.com and output it as JSON.

## Installation

```bash
npm install
```

This will install the required dependencies:
- `axios` - For HTTP requests
- `cheerio` - For HTML parsing

## Usage

### Basic Usage

Scrape all pages:
```bash
node scrape-ranccoon.js
# or
npm run scrape:all
```

### Scrape Specific Pages

```bash
# Homepage
node scrape-ranccoon.js homepage
npm run scrape:homepage

# Domain Rating page
node scrape-ranccoon.js domain-rating

# Backlink Calculator
node scrape-ranccoon.js backlink-calculator

# Leaderboard
node scrape-ranccoon.js leaderboard
npm run scrape:leaderboard
```

### Options

```bash
# Specify leaderboard type (daily, weekly, monthly)
node scrape-ranccoon.js leaderboard --leaderboard-type weekly

# Specify output file
node scrape-ranccoon.js all --output my-data.json
```

### Examples

```bash
# Scrape weekly leaderboard to custom file
node scrape-ranccoon.js leaderboard --leaderboard-type weekly --output weekly-leaderboard.json

# Scrape all pages with monthly leaderboard
node scrape-ranccoon.js all --leaderboard-type monthly --output complete-data.json
```

## Output Format

The scraper outputs JSON data with the following structure:

### Homepage
```json
{
  "page": "homepage",
  "url": "https://ranccoon.com",
  "title": "...",
  "scrapedAt": "2024-01-01T00:00:00.000Z",
  "hero": {
    "heading": "...",
    "description": "..."
  },
  "stats": {
    "trackedWebsites": 200
  },
  "navigation": {
    "links": [...]
  },
  "featuredOn": [...]
}
```

### Leaderboard
```json
{
  "page": "leaderboard",
  "type": "daily",
  "rankings": [
    {
      "rank": 1,
      "domain": "example.com",
      "domainRating": 93.0,
      "change": 0,
      "changeType": "stable",
      "profileUrl": "..."
    }
  ]
}
```

### All Pages
```json
{
  "scrapedAt": "2024-01-01T00:00:00.000Z",
  "baseUrl": "https://ranccoon.com",
  "pages": {
    "homepage": {...},
    "domainRating": {...},
    "backlinkCalculator": {...},
    "leaderboard": {...}
  }
}
```

## API Usage

You can also use the scraper as a module:

```javascript
const scraper = require('./scrape-ranccoon.js');

// Scrape homepage
const homepage = await scraper.scrapeHomepage();

// Scrape leaderboard
const leaderboard = await scraper.scrapeLeaderboard('weekly');

// Scrape all
const allData = await scraper.scrapeAll('monthly');
```

## Notes

- The scraper respects rate limits and includes proper headers
- Default output file is `ranccoon-data.json`
- All timestamps are in ISO 8601 format
- The scraper handles errors gracefully

## Error Handling

If a page fails to scrape, the error message will be included in the output:

```json
{
  "page": "domain-rating",
  "error": "Error message here"
}
```

## Requirements

- Node.js 14+ 
- npm or yarn

## License

MIT

