// /api/sendTemplate.js

import { NextResponse } from 'next/server';

// --- Credentials ---
const MESSAGEBIRD_API_KEY = 'dr2t8ASLwlzNr13fZi5ltjh9H';
const MESSAGEBIRD_CHANNEL_ID = '15e98945-548b-475e-98d0-9284ab45ca12';
const MESSAGEBIRD_WHATSAPP_NAMESPACE = '02a380eb_c1c3_4d11_9c74_3fd50ac17d02';

export async function POST(request) {
  try {
    const { recipient, templateName, params, mediaUrl } = await request.json();

    if (!recipient || !templateName) {
      return NextResponse.json({ error: 'Recipient phone number and templateName are required.' }, { status: 400 });
    }

   let formattedRecipient = String(recipient).trim();

// Remove any spaces, dashes or brackets
formattedRecipient = formattedRecipient.replace(/[\s\-\(\)]/g, '');

if (formattedRecipient.startsWith('+')) {
  // Already has country code — use as is
 
} else if (formattedRecipient.startsWith('00')) {
  // International format with 00 prefix — replace with +
  
  formattedRecipient = `+${formattedRecipient.slice(2)}`;
} else if (formattedRecipient.startsWith('0') && formattedRecipient.length <= 10) {
  // Local format with leading 0 — assume Kenya (+254)
  
  formattedRecipient = `+254${formattedRecipient.slice(1)}`;
} else if (!formattedRecipient.startsWith('+')) {
  // No prefix at all — add +
  
  formattedRecipient = `+${formattedRecipient}`;
}

    let processedParams = params;

    if (params && params.length > 0 && params[0].default && /^\d+$/.test(params[0].default)) {
      console.log(`Original param "${params[0].default}" is numeric. Replacing with "there".`);
      processedParams = [{ default: 'there' }, ...params.slice(1)];
    }

    const components = [];

    if (mediaUrl) {
      // Determine media type based on URL extension
      const isVideo = mediaUrl.toLowerCase().endsWith('.mp4'); // Add other video formats if needed

      components.push({
        type: 'header',
        parameters: [{
          type: isVideo ? 'video' : 'image', // <--- DYNAMICALLY SET HERE
          [isVideo ? 'video' : 'image']: { url: mediaUrl }
        }],
      });
    }

    if (processedParams && processedParams.length > 0) {
      components.push({
        type: 'body',
        parameters: processedParams.map(param => ({
          type: 'text',
          text: param.default,
        })),
      });
    }

    const messageBirdPayload = {
      to: formattedRecipient,
      from: MESSAGEBIRD_CHANNEL_ID,
      type: 'hsm',
      content: {
        hsm: {
          namespace: MESSAGEBIRD_WHATSAPP_NAMESPACE,
          templateName: templateName,
          language: { policy: 'deterministic', code: 'en' },
          components: components,
        },
      },
    };

    console.log("FINAL PAYLOAD TO MESSAGEBIRD:", JSON.stringify(messageBirdPayload, null, 2));

    const response = await fetch('https://conversations.messagebird.com/v1/send', {
      method: 'POST',
      headers: {
        'Authorization': `AccessKey ${MESSAGEBIRD_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messageBirdPayload),
    });

    const responseData = await response.json();

    if (!response.ok) {
      console.error('Error from MessageBird API:', responseData);
      const errorMessage = responseData.errors?.[0]?.description || 'An unknown error occurred.';
      return NextResponse.json({ error: 'Failed to send template.', details: errorMessage }, { status: response.status });
    }

    return NextResponse.json({ success: true, message: 'Template message request sent successfully.', responseData });

  } catch (error) {
    console.error('Internal server error in /api/sendTemplate:', error);
    return NextResponse.json({ error: 'An unexpected internal server error occurred.' }, { status: 500 });
  }
}