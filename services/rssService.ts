import { RSSItem, FeedSource } from '../types';

export const fetchRSSFeed = async (source: FeedSource): Promise<RSSItem[]> => {
  // Array of proxies to try in order
  const proxyStrategies = [
    // Strategy 1: CorsProxy.io (Fast and reliable)
    async (url: string) => {
      const res = await fetch(`/.netlify/functions/rss?url=${encodeURIComponent(url)}`)
      if (!res.ok) throw new Error(`Network response was not ok: ${res.statusText}`);
      return res.text();
    },
    // // Strategy 2: CodeTabs (Fallback)
    // async (url: string) => {
    //   const res = await fetch(`https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`);
    //   if (!res.ok) throw new Error(`Network response was not ok: ${res.statusText}`);
    //   return res.text();
    // }
  ];

  for (const strategy of proxyStrategies) {
    try {
      const xmlContent = await strategy(source.url);
      
      // Basic check if content looks like XML
      if (!xmlContent || (!xmlContent.includes('<rss') && !xmlContent.includes('<feed') && !xmlContent.includes('<rdf') && !xmlContent.includes('<?xml'))) {
        throw new Error('Invalid XML content');
      }

      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlContent, "text/xml");
      
      const parseError = xmlDoc.querySelector('parsererror');
      if (parseError) {
        throw new Error('XML Parsing Error');
      }
      
      // Handle both RSS <item> and Atom <entry>
      const items = Array.from(xmlDoc.querySelectorAll("item, entry"));
      
      if (items.length === 0) {
          // If no items found, maybe parsing failed or empty feed, try next proxy
          throw new Error('No items found in feed');
      }

      return items.map((item) => {
        const title = item.querySelector("title")?.textContent || "Untitled";
        
        // Link handling (Atom uses href attribute, RSS uses text content)
        const linkNode = item.querySelector("link");
        const link = linkNode?.textContent || linkNode?.getAttribute('href') || "";
        
        const guid = item.querySelector("guid, id")?.textContent || link;
        
        const pubDate = item.querySelector("pubDate, published, updated")?.textContent || "";
        
        const descriptionNode = item.querySelector("description, summary, content");
        const description = descriptionNode?.textContent || "";
        
        // Basic cleanup of description for snippet
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = description;
        const contentSnippet = (tempDiv.textContent || tempDiv.innerText || "").trim().slice(0, 300);

        let isoDate = new Date().toISOString();
        try {
            if (pubDate) {
                const dateObj = new Date(pubDate);
                if (!isNaN(dateObj.getTime())) {
                    isoDate = dateObj.toISOString();
                }
            }
        } catch (e) {
            // keep default date
        }

        return {
          id: guid,
          sourceId: source.id,
          title,
          link,
          pubDate,
          contentSnippet: contentSnippet + (contentSnippet.length >= 300 ? '...' : ''),
          isoDate
        };
      });
    } catch (error) {
      console.warn(`Strategy failed for ${source.url}:`, error);
      // Continue to next strategy
    }
  }

  console.error(`All fetch strategies failed for ${source.url}`);
  return [];
};

export const fetchAllFeeds = async (sources: FeedSource[]): Promise<RSSItem[]> => {
  const promises = sources.map(source => fetchRSSFeed(source));
  const results = await Promise.all(promises);
  // Flatten array
  return results.flat().sort((a, b) => {
    return new Date(b.isoDate || 0).getTime() - new Date(a.isoDate || 0).getTime();
  });
};