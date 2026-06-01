/**
 * TyreFix — Google Maps Tyre Puncture Shop Scraper
 * 
 * Scrapes shop data by clicking each result to get coordinates from the URL.
 * Loops through all districts in Kerala, focusing on Malappuram and Calicut.
 * Inserts into Supabase via REST API (avoids ws dependency issue).
 *
 * Usage: node scraper/scrape-shops.js
 */

import puppeteer from 'puppeteer';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

// ============ CONFIGURATION ============
// Prioritize Malappuram and Kozhikode (Calicut), then the rest of Kerala
const DISTRICTS = [
  'Malappuram', 'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod',
  'Palakkad', 'Thrissur', 'Ernakulam', 'Idukki', 'Kottayam', 
  'Alappuzha', 'Pathanamthitta', 'Kollam', 'Thiruvananthapuram'
];
const MAX_SHOPS_PER_DISTRICT = 15; // Limit per district to keep scraping time reasonable
const SCROLL_DELAY = 2500;

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;
// ========================================

async function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/** Insert a shop into Supabase via REST API */
async function insertShop(shop) {
  if (!SUPABASE_URL || !SUPABASE_KEY) return { error: 'No credentials' };

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/shops`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify(shop),
    });

    if (!res.ok) {
      const text = await res.text();
      return { error: text };
    }
    return { error: null };
  } catch (err) {
    return { error: err.message };
  }
}

async function scrapeShops() {
  console.log(`\n🔍 Target Districts: ${DISTRICTS.join(', ')}\n`);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--lang=en-US'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.setUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  );

  const allShops = [];
  const uniqueShopLinks = new Map(); // Store links to avoid visiting the same shop twice

  try {
    // Collect links for all districts
    for (const district of DISTRICTS) {
      const searchQuery = `tyre puncture repair shop near ${district}, Kerala`;
      console.log(`\n🌐 Searching in: ${district} ("${searchQuery}")`);
      
      const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(searchQuery)}`;
      await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });
      await delay(2000);

      const feedSelector = '[role="feed"]';
      await page.waitForSelector(feedSelector, { timeout: 10000 }).catch(() => {});

      let scrollAttempts = 0;
      while (scrollAttempts < 5) { // less scrolls per district to keep it faster
        const count = await page.evaluate((sel) => {
          const feed = document.querySelector(sel);
          if (!feed) return 0;
          feed.scrollTop = feed.scrollHeight;
          return feed.querySelectorAll('a[href*="/maps/place/"]').length;
        }, feedSelector);

        if (count >= MAX_SHOPS_PER_DISTRICT) break;
        await delay(SCROLL_DELAY);
        scrollAttempts++;
      }

      const districtLinks = await page.evaluate(() => {
        const links = [];
        const anchors = document.querySelectorAll('a[href*="/maps/place/"]');
        anchors.forEach(a => {
          const href = a.href;
          const label = a.getAttribute('aria-label') || '';
          if (label) {
            links.push({ href, label });
          }
        });
        return links;
      });
      
      let addedInDistrict = 0;
      for (const link of districtLinks) {
        if (!uniqueShopLinks.has(link.label)) {
          uniqueShopLinks.set(link.label, link.href);
          addedInDistrict++;
        }
        if (addedInDistrict >= MAX_SHOPS_PER_DISTRICT) break;
      }
      
      console.log(`   Found ${addedInDistrict} new unique shops in ${district}. Total in queue: ${uniqueShopLinks.size}`);
    }

    console.log(`\n📊 Found ${uniqueShopLinks.size} total unique shop links across Kerala. Visiting each...\n`);

    // Visit each shop page to extract details
    let i = 0;
    for (const [label, href] of uniqueShopLinks.entries()) {
      i++;
      process.stdout.write(`  [${i}/${uniqueShopLinks.size}] ${label.slice(0, 50)}... `);

      try {
        await page.goto(href, { waitUntil: 'networkidle2', timeout: 15000 });
        await delay(1500);

        const currentUrl = page.url();
        let latitude = 0, longitude = 0;
        const coordMatch = currentUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (coordMatch) {
          latitude = parseFloat(coordMatch[1]);
          longitude = parseFloat(coordMatch[2]);
        }

        if (latitude === 0 || longitude === 0) {
          const coords = await page.evaluate(() => {
            const metaUrl = document.querySelector('meta[property="og:url"]')?.content || '';
            const match = metaUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
            if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
            return null;
          });
          if (coords) {
            latitude = coords.lat;
            longitude = coords.lng;
          }
        }

        if (latitude === 0 || longitude === 0) {
          console.log('⚠️ No coordinates');
          continue;
        }

        const details = await page.evaluate(() => {
          const getName = () => {
            const el = document.querySelector('h1.DUwDvf, h1[data-attrid]');
            return el?.textContent?.trim() || '';
          };
          const getAddress = () => {
            const el = document.querySelector('[data-item-id="address"] .fontBodyMedium, button[data-tooltip="Copy address"] .Io6YTe');
            return el?.textContent?.trim() || '';
          };
          const getPhone = () => {
            const el = document.querySelector('[data-item-id^="phone"] .fontBodyMedium, button[data-tooltip="Copy phone number"] .Io6YTe');
            return el?.textContent?.trim() || '';
          };
          const getRating = () => {
            const el = document.querySelector('div.F7nice span[aria-hidden="true"]');
            return el ? parseFloat(el.textContent) : 0;
          };
          const getHours = () => {
            const inlineEl = document.querySelector('.t39EBf .ZDu9vd span');
            return inlineEl?.textContent || '';
          };
          return {
            name: getName(),
            address: getAddress(),
            phone: getPhone(),
            rating: getRating(),
            inlineText: getHours(),
          };
        });

        let opening_time = '08:00';
        let closing_time = '21:00';
        const inlineText = details.inlineText || '';
        
        const openMatch = inlineText.match(/Opens?\s+(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
        const closeMatch = inlineText.match(/Closes?\s+(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
        
        if (openMatch) {
          let h = parseInt(openMatch[1]);
          const m = openMatch[2] || '00';
          if (openMatch[3].toUpperCase() === 'PM' && h !== 12) h += 12;
          if (openMatch[3].toUpperCase() === 'AM' && h === 12) h = 0;
          opening_time = `${h.toString().padStart(2, '0')}:${m}`;
        }
        if (closeMatch) {
          let h = parseInt(closeMatch[1]);
          const m = closeMatch[2] || '00';
          if (closeMatch[3].toUpperCase() === 'PM' && h !== 12) h += 12;
          if (closeMatch[3].toUpperCase() === 'AM' && h === 12) h = 0;
          closing_time = `${h.toString().padStart(2, '0')}:${m}`;
        }

        const shop = {
          name: details.name || label,
          address: details.address || '',
          phone: details.phone || '',
          latitude,
          longitude,
          opening_time,
          closing_time,
          days_open: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          rating: details.rating || 0,
          image_url: '',
          is_active: true,
        };

        allShops.push(shop);
        console.log(`✅ ${shop.phone || 'no phone'} (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);

      } catch (err) {
        console.log(`⚠️ Error: ${err.message.slice(0, 60)}`);
      }
    }

    console.log(`\n📍 ${allShops.length} shops scraped successfully!\n`);

    // 5. Save to JSON
    const outputPath = './scraper/scraped-shops.json';
    fs.writeFileSync(outputPath, JSON.stringify(allShops, null, 2));
    console.log(`💾 Saved to ${outputPath}`);

    // 6. Insert into Supabase via REST API
    if (SUPABASE_URL && SUPABASE_KEY) {
      console.log('\n📤 Inserting into Supabase...');
      let inserted = 0;
      for (const shop of allShops) {
        const { error } = await insertShop(shop);
        if (error) {
          if (error.includes('duplicate') || error.includes('23505')) {
            console.log(`   ⏭️  Duplicate: ${shop.name}`);
          } else {
            console.log(`   ❌ ${shop.name}: ${error.slice(0, 80)}`);
          }
        } else {
          console.log(`   ✅ ${shop.name}`);
          inserted++;
        }
      }
      console.log(`\n🎉 Inserted ${inserted} new shops into Supabase!`);
    } else {
      console.log('\n⚠️  No Supabase credentials found in .env');
    }

  } catch (err) {
    console.error('❌ Scraping failed:', err.message);
  } finally {
    await browser.close();
  }
}

scrapeShops().catch(console.error);
