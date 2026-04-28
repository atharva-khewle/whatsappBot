const qrcode = require('qrcode-terminal');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');

// Configuration
const allowedNumber = "917385322705@c.us";
const rapidApiKey = "74864aecc2msh74809275a8c1887p1dbee4jsn1dd1dcb90c8b";
const rapidApiHost = "ai-text-to-image-generator-api.p.rapidapi.com";
const imageApiUrl = "https://ai-text-to-image-generator-api.p.rapidapi.com/3D";
const geminiApiKey = 'AIzaSyBcox681xg8Y7ty5v8uUtOT7nV_tE-g8K8';
const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-8b:generateContent?key=${geminiApiKey}`;
const targetGroupId = "120363398768606209@g.us"; // Bazooka Ai group id
const aiGroupId = "13135550202@c.us";

const Whatsapp = new Client({ authStrategy: new LocalAuth() });




// Ensure the /imagesbyai folder exists
const imagesDir = path.join(__dirname, 'imagesbyai'); // Define imagesDir globally
if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir);
}

// QR Code Generation
Whatsapp.on('qr', qr => qrcode.generate(qr, { small: true }));

// Ready Event
Whatsapp.on('ready', () => {
  console.log('Client is ready!');
  console.log("starting ai image generation process...");
  startPeriodicImageGeneration()
});

// Message Handling
Whatsapp.on('message', async message => {
    try {
      console.log("message received...");
    } catch (error) {
        console.error("Error:", error);
    }
});

//monitors all messages whatever the case
Whatsapp.on('message_create', async message => {
  try {
    // console.log("▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼")
    // console.log("Message detected in message_create:", message.body);
    // console.log("▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲");
    if (aiGroupId === message.from) {
      aimsg(message);
    }
  } catch (error) {
      console.error("Error:", error);
  }
});

Whatsapp.initialize();

// Function to Handle Image Generation
async function handleImageGeneration(message) {
    try {
        const imageResponse = await axios.post(imageApiUrl, { inputs: message.body }, {
            headers: {
                'x-rapidapi-key': rapidApiKey,
                'x-rapidapi-host': rapidApiHost,
                'Content-Type': 'application/json'
            }
        });
        const imageUrl = imageResponse.data.url || "Couldn't generate an image.";
        message.reply(`Here is your generated image: ${imageUrl}`);
    } catch (error) {
        console.error("Error generating image:", error);
        message.reply("Failed to generate the image.");
    }
}

// Function to Handle Gemini API Response
async function handleGeminiResponse(message) {
    try {
        const requestData = {
            contents: [{ parts: [{ text: message.body }] }]
        };

        console.log("Request payload:", JSON.stringify(requestData, null, 2));
        const response = await axios.post(geminiUrl, requestData, {
            headers: { 'Content-Type': 'application/json' }
        });

        let botReply = "";
        const candidate = response.data.candidates?.[0];
        if (candidate?.content?.parts) {
            candidate.content.parts.forEach(part => {
                botReply += part.text || JSON.stringify(part);
            });
        } else {
            botReply = "Sorry, I couldn't process that.";
        }

        console.log("Final bot reply:", botReply);
        message.reply(botReply);
    } catch (error) {
        console.error("Error contacting Gemini API:", error);
        message.reply("Oops! Something went wrong while contacting Gemini API.");
    }
}



async function detectGroupIdWithMessage(message) {
    try {
        const chat = await message.getChat();
        const groupId = chat.id._serialized;
        console.log("Group ID:", groupId);
        console.log("Group name:", chat.name);
        console.log("Message:", message.body);
        console.log("----------------------------------");
    } catch (error) {
        console.error("Error handling group messages:", error);
    }
}



// Standalone Functions for Future Use (Not Used in the Main Logic)
// Function to Handle Group Messages
async function handleGroupMessages(message) {

  if (message.from === targetGroupId) { // Check if the message is from the target group
      try {
          const chat = await message.getChat(); // Await the chat object
          const groupId = chat.id._serialized;
          console.log("Group ID:", groupId);
          console.log("Group name:", chat.name);
          console.log("Message:", message.body);
          console.log("----------------------------------");

          // Example: Log if the message contains "aiisai"
          if (message.body.toLowerCase().includes("aiisai")) {
              console.log(`Group ID: ${groupId} - Keyword "aiisai" detected.`);
          }
      } catch (error) {
          console.error("Error handling group messages:", error);
      }
  }
}


// Function to Interact with LM Studio Server
async function interactWithLMStudio(message) {
    const requestData = {
        model: "qwen2.5-coder-14b-instruct",
        messages: [
            { "role": "system", "content": "you are professional interior designer recommendation bot" },
            { "role": "user", "content": message.body }
        ],
        temperature: 0.7,
        max_tokens: -1,
        stream: false
    };
    try {
        const response = await axios.post('http://192.168.56.1:4141/v1/chat/completions', requestData, {
            headers: { 'Content-Type': 'application/json' }
        });
        const botReply = response.data.choices?.[0]?.message?.content || "Sorry, I couldn't process that.";
        message.reply(botReply);
    } catch (error) {
        console.error("Error interacting with LM Studio:", error);
        message.reply("Oops! Something went wrong while contacting LM Studio.");
    }
}



// AIMSG Function
async function aimsg(message) {
  try {
      const chat = await message.getChat();
      const groupId = chat.id._serialized;

      // Log basic message details
      console.log("----------------------------------");
      console.log("Message detected:");
      console.log("Group ID:", groupId);
      console.log("Group name:", chat.name);
      console.log("Message:", message.body);

      // Handle Images
      if (message.hasMedia) {
          const media = await message.downloadMedia();
          if (media) {
              const fileName = `${Date.now()}.${media.mimetype.split('/')[1]}`;
              const filePath = path.join(imagesDir, fileName);
              fs.writeFileSync(filePath, media.data, { encoding: 'base64' });
              console.log(`Image saved: ${filePath}`);
          }
      }

      // Handle Streamed Messages
      if (!message.fromMe && !message.hasMedia) {
          let fullMessage = "";

          // Check if this is part of a streamed message
          if (message.body.trim().endsWith(".")) {
              // If the message ends with a period, treat it as the final part
              fullMessage += message.body.trim();
              console.log("Final streamed message:", fullMessage);
          } else {
              // Append partial messages
              fullMessage += message.body.trim() + " ";
              console.log("Partial streamed message:", fullMessage);
          }
      }
  } catch (error) {
      console.error("Error in aimsg:", error);
  }
}

///////////////////////////////////////////////////////////////Ai image generate with whatsapp meta ai ///////////////////////////

const fixedPrompt = `
Generate a surreal, monochromatic comic-style image prompt featuring 1-3 aliens or surreal beings engaged in an absurd yet stoic scenario. Follow these strict rules:1. Characters (Randomize):Alien Type: [Absurd hybrid] + [boring/stoic job](e.g., ‘a four-eyed mollusk wearing a janitor’s uniform’ / ‘a crystalline bureaucrat with calculator-shaped tentacles’)Activity: [Mundane task] + [surreal twist](e.g., ‘filing paperwork while floating in a void’ / ‘polishing a black hole with a rag made of static’)2. Scenario:Conflict: [Trivial problem] + [cosmic solution](e.g., ‘debating who forgot to water the sentient office plant, now devouring Jupiter’ / ‘calmly fixing a UFO with duct tape as the universe collapses’)3. Visual Rules:Color Palette: 3 colors max—pick one desaturated base (slate gray, rust, ash) + one muted accent (faded neon green, bloodstone red) + one void tone (pitch black, starchild white).Style: Detailed comic art with heavy ink lines, crosshatching, and flat shading. Reference Moebius meets retro sci-fi propaganda posters.Composition: Symmetrical or grid-based panels for a "vintage comic" feel.4. Mandatory Elements:Stoic Mood: No exaggerated expressions—aliens must look bored, deadpan, or mildly annoyed despite the chaos.Absurd Prop: Add one useless cosmic object (e.g., a briefcase full of dying stars / a coffee mug labeled ‘Galaxy’s Best Employee’).Environmental Absurdity: One quietly surreal detail (e.g., ‘a black hole spinning lazily like a ceiling fan’ / ‘gravity works sideways, but nobody acknowledges it’).5. Chaos Variables (Rotate in Each Prompt):Alien Trait: [Body part] + [mundane object fusion](e.g., ‘antennae made of filing cabinets’ / ‘hands replaced with rotary phones’)Location: [Boring place] + [cosmic modifier](e.g., ‘a break room inside a comet’ / ‘a parking lot on a neutron star’)
`; 


// Function to Fetch Response from Gemini API
async function fetchGeminiResponse(prompt) {
  try {
      const requestData = {
          contents: [{ parts: [{ text: prompt }] }]
      };

      console.log("Request payload to Gemini API:", JSON.stringify(requestData, null, 2));
      const response = await axios.post(geminiUrl, requestData, {
          headers: { 'Content-Type': 'application/json' }
      });

      let botReply = "";
      const candidate = response.data.candidates?.[0];
      if (candidate?.content?.parts) {
          candidate.content.parts.forEach(part => {
              botReply += part.text || JSON.stringify(part);
          });
      } else {
          botReply = "Sorry, I couldn't process that.";
      }

      console.log("Final Gemini response:", botReply);
      return botReply;
  } catch (error) {
      console.error("Error contacting Gemini API:", error);
      return "Oops! Something went wrong while contacting Gemini API.";
  }
}

// Function to Periodically Send Image Generation Requests

// Function to Periodically Send Image Generation Requests
function startPeriodicImageGeneration() {
  const intervalBetweenMessages = 10 * 60 * 1000; // 10 minutes in milliseconds
  const totalImages = 3; // Total number of images to generate

  console.log("inside of startPeriodicImageGeneration. it just started");

  // Asynchronous function to handle image generation
  async function generateImages() {
      console.log("Starting image generation process...");
      for (let i = 0; i < totalImages; i++) {
          try {
              console.log(`Generating image ${i + 1} of ${totalImages}...`);

              // Fetch response from Gemini API
              console.log(`Sending fixed prompt to Gemini API...`);
              const geminiResponse = await fetchGeminiResponse(fixedPrompt);
              console.log(`Gemini response received: ${geminiResponse}`);

              // Send the Gemini response to the Meta AI group
              console.log(`Sending Gemini response to Meta AI group...`);
              const chat = await Whatsapp.getChatById(aiGroupId);
              console.log(`Sending Gemini response to AI group: ${geminiResponse}`);
              // await chat.sendMessage(`/imagine      ${geminiResponse}`);
              sendMessageToMetaAI(chat, `hi how are you donig`);



              // Wait for 10 minutes before generating the next image
              if (i < totalImages - 1) {
                  console.log(`Waiting for 10 minutes before generating the next image...`);
                  await new Promise(resolve => setTimeout(resolve, intervalBetweenMessages));
              }
          } catch (error) {
              console.error(`Error generating image ${i + 1}:`, error);
          }
      }
      console.log("All images generated successfully.");
  }

  // Start the image generation process
  generateImages();
}

async function sendMessageToMetaAI(chat, message) {
  try {
      // Simulate typing indicator
      await chat.sendStateTyping(); // Start typing indicator
      console.log("Simulating typing...");
      await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000)); // Random delay (2-5 seconds)

      // Send the message
      console.log(`Sending message to Meta AI: ${message}`);
      await chat.sendMessage(message);

      // Stop typing indicator
      await chat.clearState(); // Clear typing indicator
  } catch (error) {
      console.error("Error sending message to Meta AI:", error);
  }
}