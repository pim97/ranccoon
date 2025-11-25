/**
 * Ranccoon Scraper
 * 
 * This script scrapes various pages from ranccoon.com and outputs the data as JSON.
 * 
 * Usage:
 *   node scrape-ranccoon.js [page-type] [options]
 * 
 * Page Types:
 *   - homepage: Scrape the main homepage
 *   - domain-rating: Scrape domain rating page
 *   - backlink-calculator: Scrape backlink calculator page
 *   - leaderboard: Scrape leaderboard (daily/weekly/monthly)
 *   - all: Scrape all available pages
 * 
 * Options:
 *   --leaderboard-type: daily|weekly|monthly (default: daily)
 *   --output: Output file path (default: ranccoon-data.json)
 * 
 * Example:
 *   node scrape-ranccoon.js leaderboard --leaderboard-type weekly --output weekly-leaderboard.json
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

// Configuration
const BASE_URL = 'https://ranccoon.com';
const DEFAULT_OUTPUT = 'ranccoon-data.json';

// User agent to mimic a real browser
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * Fetch and parse HTML from a URL
 */
async function fetchPage(url) {
    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
                'Upgrade-Insecure-Requests': '1'
            },
            timeout: 30000
        });
        return cheerio.load(response.data);
    } catch (error) {
        console.error(`Error fetching ${url}:`, error.message);
        throw error;
    }
}

/**
 * Scrape homepage
 */
async function scrapeHomepage() {
    console.log('Scraping homepage...');
    const $ = await fetchPage(BASE_URL);
    
    const data = {
        page: 'homepage',
        url: BASE_URL,
        title: $('title').text().trim(),
        scrapedAt: new Date().toISOString(),
        hero: {
            heading: $('h1').first().text().trim(),
            description: $('main section').first().find('p, div').first().text().trim(),
        },
        features: [],
        stats: {
            trackedWebsites: null
        },
        navigation: {
            links: []
        }
    };

    // Extract navigation links
    $('nav a').each((i, elem) => {
        const $link = $(elem);
        const href = $link.attr('href');
        const text = $link.text().trim();
        if (href && text) {
            data.navigation.links.push({
                text: text,
                href: href.startsWith('http') ? href : BASE_URL + href
            });
        }
    });

    // Extract stats (e.g., "We track 200+ websites")
    const pageText = $('body').text();
    const statsMatch = pageText.match(/(\d+)\+?\s*(website|site)/i);
    if (statsMatch) {
        data.stats.trackedWebsites = parseInt(statsMatch[1]);
    }

    // Extract featured badges/platforms
    data.featuredOn = [];
    $('img[alt*="Featured"], img[alt*="badge"], img[alt*="Product Hunt"]').each((i, elem) => {
        const $img = $(elem);
        const alt = $img.attr('alt') || '';
        const src = $img.attr('src') || '';
        const parentLink = $img.closest('a');
        const linkHref = parentLink.length ? parentLink.attr('href') : null;
        
        if (alt) {
            data.featuredOn.push({
                name: alt,
                imageUrl: src.startsWith('http') ? src : BASE_URL + src,
                link: linkHref ? (linkHref.startsWith('http') ? linkHref : BASE_URL + linkHref) : null
            });
        }
    });

    return data;
}

/**
 * Scrape domain rating page
 */
async function scrapeDomainRating() {
    console.log('Scraping domain rating page...');
    const $ = await fetchPage(`${BASE_URL}/domain-rating`);
    
    const data = {
        page: 'domain-rating',
        url: `${BASE_URL}/domain-rating`,
        title: $('title').text().trim(),
        scrapedAt: new Date().toISOString(),
        content: {
            heading: $('h1, h2').first().text().trim(),
            description: $('main p, main div').first().text().trim()
        }
    };

    return data;
}

/**
 * Scrape backlink calculator page
 */
async function scrapeBacklinkCalculator() {
    console.log('Scraping backlink calculator page...');
    const $ = await fetchPage(`${BASE_URL}/backlink-calculator`);
    
    const data = {
        page: 'backlink-calculator',
        url: `${BASE_URL}/backlink-calculator`,
        title: $('title').text().trim(),
        scrapedAt: new Date().toISOString(),
        content: {
            heading: $('h1, h2').first().text().trim(),
            description: $('main p, main div').first().text().trim()
        }
    };

    // Try to extract slider value if present
    const sliderValue = $('input[type="range"], [role="slider"]').attr('value') || 
                       $('input[type="range"], [role="slider"]').attr('aria-valuenow');
    if (sliderValue) {
        data.calculator = {
            defaultValue: parseFloat(sliderValue)
        };
    }

    return data;
}

/**
 * Scrape leaderboard
 */
async function scrapeLeaderboard(type = 'daily') {
    console.log(`Scraping ${type} leaderboard...`);
    const $ = await fetchPage(`${BASE_URL}/leaderboard`);
    
    const data = {
        page: 'leaderboard',
        url: `${BASE_URL}/leaderboard`,
        title: $('title').text().trim(),
        scrapedAt: new Date().toISOString(),
        type: type,
        rankings: []
    };

    // Extract leaderboard entries
    // Look for links that contain domain names and DR values
    $('a[href*="/dashboard/domains/"]').each((i, elem) => {
        const $link = $(elem);
        const text = $link.text().trim();
        const href = $link.attr('href');
        
        // Parse text like "🥇 example.com DR 93.0 −" or "🥈 ranccoon.com DR 15.0 + 3.0"
        const match = text.match(/(?:🥇|🥈|🥉|\d+)\s+([^\s]+)\s+DR\s+([\d.]+)\s*([\+\-]?)\s*([\d.]*)/);
        if (match) {
            const domain = match[1];
            const dr = parseFloat(match[2]);
            const change = match[3] + (match[4] || '0');
            const changeValue = parseFloat(change) || 0;
            
            data.rankings.push({
                rank: i + 1,
                domain: domain,
                domainRating: dr,
                change: changeValue,
                changeType: changeValue > 0 ? 'increase' : changeValue < 0 ? 'decrease' : 'stable',
                profileUrl: href ? (href.startsWith('http') ? href : BASE_URL + href) : null
            });
        }
    });

    // Extract leaderboard type buttons/indicators
    data.availableTypes = [];
    $('button, [role="button"]').each((i, elem) => {
        const $btn = $(elem);
        const text = $btn.text().trim();
        if (text.match(/(Daily|Weekly|Monthly|🌅|📅|👑)/)) {
            data.availableTypes.push(text);
        }
    });

    // Extract leaderboard description/notes
    const description = $('main').text();
    const notesMatch = description.match(/(Daily|Weekly|Monthly).*?(\d+)\s*(hour|day|day)/i);
    if (notesMatch) {
        data.notes = {
            period: notesMatch[1],
            duration: notesMatch[2] + ' ' + notesMatch[3]
        };
    }

    return data;
}

/**
 * Scrape all pages
 */
async function scrapeAll(leaderboardType = 'daily') {
    console.log('Scraping all pages...');
    
    const results = {
        scrapedAt: new Date().toISOString(),
        baseUrl: BASE_URL,
        pages: {}
    };

    try {
        results.pages.homepage = await scrapeHomepage();
    } catch (error) {
        console.error('Error scraping homepage:', error.message);
        results.pages.homepage = { error: error.message };
    }

    try {
        results.pages.domainRating = await scrapeDomainRating();
    } catch (error) {
        console.error('Error scraping domain rating:', error.message);
        results.pages.domainRating = { error: error.message };
    }

    try {
        results.pages.backlinkCalculator = await scrapeBacklinkCalculator();
    } catch (error) {
        console.error('Error scraping backlink calculator:', error.message);
        results.pages.backlinkCalculator = { error: error.message };
    }

    try {
        results.pages.leaderboard = await scrapeLeaderboard(leaderboardType);
    } catch (error) {
        console.error('Error scraping leaderboard:', error.message);
        results.pages.leaderboard = { error: error.message };
    }

    return results;
}

/**
 * Main function
 */
async function main() {
    const args = process.argv.slice(2);
    const pageType = args[0] || 'all';
    
    // Parse options
    const options = {
        leaderboardType: 'daily',
        output: DEFAULT_OUTPUT
    };

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--leaderboard-type' && args[i + 1]) {
            options.leaderboardType = args[i + 1];
        }
        if (args[i] === '--output' && args[i + 1]) {
            options.output = args[i + 1];
        }
    }

    let data;

    try {
        switch (pageType.toLowerCase()) {
            case 'homepage':
                data = await scrapeHomepage();
                break;
            case 'domain-rating':
                data = await scrapeDomainRating();
                break;
            case 'backlink-calculator':
                data = await scrapeBacklinkCalculator();
                break;
            case 'leaderboard':
                data = await scrapeLeaderboard(options.leaderboardType);
                break;
            case 'all':
            default:
                data = await scrapeAll(options.leaderboardType);
                break;
        }

        // Write to file
        const outputPath = path.resolve(options.output);
        fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf8');
        
        console.log(`\n✅ Scraping completed successfully!`);
        console.log(`📄 Data saved to: ${outputPath}`);
        console.log(`📊 Total entries: ${JSON.stringify(data).length} characters`);
        
        // Print summary
        if (data.rankings) {
            console.log(`\n🏆 Leaderboard entries: ${data.rankings.length}`);
        }
        if (data.pages) {
            console.log(`📑 Pages scraped: ${Object.keys(data.pages).length}`);
        }

    } catch (error) {
        console.error('❌ Scraping failed:', error.message);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    main().catch(console.error);
}

// Export functions for use as module
module.exports = {
    scrapeHomepage,
    scrapeDomainRating,
    scrapeBacklinkCalculator,
    scrapeLeaderboard,
    scrapeAll,
    BASE_URL
};

