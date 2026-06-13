import type { APIRoute } from 'astro';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const { message } = await request.json();
    if (!message) {
      return new Response(JSON.stringify({ error: 'Message content is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const apiKey = import.meta.env.GEMINI_API_KEY;

    if (apiKey && apiKey !== 'your_gemini_api_key_here') {
      try {
        // Send request to Gemini API
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are the AI Event Assistant for Apex Snaps Photo Booth Rentals. 
                      Apex Snaps provides premium luxury photo booth activations for weddings, galas, and VIP corporate events.
                      Here is our package pricing:
                      1. Apex Elite Digital & Prints: $1,499. Includes unlimited 4x6 prints, studio-grade softbox lighting, DSLR camera, choice of premium tension fabric backdrop, custom overlays, email/SMS sharing.
                      2. Vogue Runway Glam Studio: $2,199. Hollywood high-contrast monochromatic filters, AI skin-smoothing, red carpet with stanchions, printed guestbook.
                      3. AI Fantasy Holographic Cards: $3,299. Custom AI generative character styling, holographic collectible print cards, zero green-screen requirement.
                      
                      Keep your answers concise, premium, and focused on assisting the guest with package features, pricing, or booking details. Remind them they can reserve in real-time on our /booking page.
                      
                      User question: ${message}`
                    }
                  ]
                }
              ]
            })
          }
        );

        const data = await response.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "I apologize, I am experiencing a connection timeout. Let me review your request.";
        
        return new Response(JSON.stringify({ reply }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (geminiError) {
        console.error("Gemini API direct call failed:", geminiError);
        // Fall back to rule-based system on API error
      }
    }

    // --- RULE-BASED OFFLINE FALLBACK ---
    const q = message.toLowerCase();
    let reply = "Thank you for reaching out to Apex Snaps. I am happy to assist you with package options, pricing details, or custom reservations. Feel free to explore our /booking or /packages page.";

    if (q.includes('price') || q.includes('cost') || q.includes('rate') || q.includes('how much')) {
      reply = "Apex Snaps offers three luxury packages:\n- Apex Elite Digital & Prints: $1,499 (Standard luxury print setup)\n- Vogue Runway Glam Studio: $2,199 (Hollywood skin-smoothing & B&W filter)\n- AI Fantasy Holographic Cards: $3,299 (AI generative portrait cards)\n\nYou can book any package directly on our /booking page or request custom options via /contact.";
    } else if (q.includes('wedding') || q.includes('bride') || q.includes('groom')) {
      reply = "For weddings, we recommend the Vogue Runway Glam Studio ($2,199). It includes our custom skin-smoothing filter, a red-carpet entry layout, and a leather guestbook compiled during the event. You can learn more on our /weddings page.";
    } else if (q.includes('ai') || q.includes('card') || q.includes('trading') || q.includes('holo')) {
      reply = "Our AI Fantasy Holographic Cards package ($3,299) turns attendees into collectible character cards on-the-fly without a green screen. It's the ultimate activation for corporate galas and VIP brand campaigns. Read more on /ai-trading-cards.";
    } else if (q.includes('avail') || q.includes('book') || q.includes('schedule') || q.includes('date')) {
      reply = "You can view real-time availability calendar slots and book your date directly on our /booking page! Available dates are updated dynamically.";
    } else if (q.includes('contact') || q.includes('phone') || q.includes('email') || q.includes('address')) {
      reply = "You can reach our events coordinator team at info@apexsnaps.com or call 571-430-5887. Our creative studio is based at 2496 Sycamore Lakes CV, Herndon VA 20171.";
    }

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error("Error in chat api endpoint:", error);
    return new Response(JSON.stringify({ error: 'Server error processing request.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
