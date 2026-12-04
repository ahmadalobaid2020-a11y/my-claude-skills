---
name: manychat-claude-replies
description: Set up Claude inside ManyChat so it answers customer messages on Instagram, WhatsApp and Facebook Messenger in the owner's own voice, from the owner's own facts. Walks through the ManyChat setup step by step and writes the system prompt. Use for "خل كلود يرد على عملائي", "رد آلي انستقرام", "ربط كلود مع ManyChat", "ManyChat Claude", "auto reply to DMs", "chatbot for my Instagram".
---

# manychat-claude-replies

Based on lesson 8 of Nada Odeh's series "Claude in marketing" (Claude + ManyChat, 3-page PDF). Rewritten here as steps; the lesson is hers.

Every step below happens in the user's own ManyChat and Claude Console accounts. You cannot do them from a chat. Your job: guide one step at a time, write the system prompt, and help test. With Claude in Chrome on the user's computer, step 5 can be built for them.

## What the user needs first

- A ManyChat account on a plan that shows the Claude action (the lesson's author uses Pro; check the step is visible).
- A Claude Console account (console.anthropic.com). It is separate from the Claude chat account and needs credit: every reply costs a little.
- An Instagram Business or Creator account. Optional: a WhatsApp Business number and a Facebook page.

## Steps

1. **Connect the channels.** ManyChat > Settings: connect Instagram first, then WhatsApp and Messenger if wanted. For a WhatsApp number that already runs in the WhatsApp Business app, choose **Coexistence**. "Transfer your own number" removes the number from the app.
2. **Create the API key.** Claude Console > API keys > Create key, named e.g. `ManyChat`, with an expiry (e.g. 30 days). It is shown once: copy it straight away.
3. **Paste the key in ManyChat.** Settings > Integrations > Claude > Connect. The key goes into ManyChat only. Never ask the user to paste it into a chat; if they do, tell them to delete that key and make a new one.
4. **Create the field that holds the reply.** Settings > Fields > new User Field, type Text, named `claude_response`. Without it there is nowhere to save Claude's answer.
5. **Build the automation.** Automation > new > Start from a blank canvas:
   - Trigger: User sends a message > Detects specific words > the keyword.
   - Send Message, type Data Collection, asking e.g. "What is your question? Write it here", so it waits for the customer's answer.
   - Actions > Claude > Make request: pick the model, paste the system prompt, set Latest user message to **Last Text Input**, save the result in `claude_response`.
   - Send Message, type Data Collection, whose text is the field `claude_response`.
   - Loop: on that last message, Choose Next Step > Select Existing Step > the Actions step, so the conversation goes on question after question.

   Or, with Claude in Chrome, ask it to build an Instagram automation in ManyChat that answers customer questions with Claude, starting from a blank Flow Builder canvas.
6. **Write the system prompt** (below). This is the part that decides the quality.
7. **Test, then go live.** ManyChat's Preview does not run the Claude step (it shows a placeholder), so test with a message from a second Instagram account. Keep the trigger keyword letters only: ManyChat treats Arabic digits (١٢٣) and Latin digits (123) as different words. When the replies are right, press **Set Live**.
8. **Other channels.** In the same automation: Convert channels > Duplicate and Convert. Each channel gets its own automation.

## Writing the system prompt

Ask the user for these, in one message, and do not invent any of them:

- Name, and what they do in one sentence.
- Channels the bot answers on.
- Dialect and tone, ideally with 3 to 5 real replies they sent customers. Copy the voice from those.
- Each product or service: price, date or schedule, how to register or buy, link.
- What to say when the answer is not known.

Then fill this shape, in the user's language and dialect:

```
أنت [الاسم]، [العمل بجملة]، وترد على رسائل عملائك على [القنوات]. تكلم بصيغة المتكلم (أنا)، كأنك [الاسم] نفسه.

الأسلوب: [اللهجة]، جمل قصيرة ومباشرة، بدون رسمية وبدون مقدمات، وإيموجي واحد بالكثير.
جاوب على أي سؤال بجواب مفيد ومباشر في جملتين إلى ثلاث.

معلوماتي (استخدمها كما هي):
- [المنتج أو الخدمة]: السعر [السعر]، الموعد [الموعد]، التسجيل من [الرابط].
- [منتج أو خدمة ثانية]: [التفاصيل].

لا تخترع أسعاراً أو مواعيد أو روابط غير المكتوبة هنا. إذا سُئلت عن شيء غير مذكور قل: «[جملة التحويل، مثل: أرسل لك التفاصيل بعد قليل]».
إذا سألك أحد مباشرة هل الرد آلي، لا تنكر.
```

Keep the last line in every version: the bot must not deny being automated when asked.

Before handing it over, test the prompt yourself with 5 likely customer questions, including one whose answer is not in the facts, and show the user the replies.

## Things to tell the user

- Claude sees only the customer's latest message in this setup, not the earlier ones. All facts must be in the prompt.
- If the owner answers by hand in a conversation where the automation is running, Claude still answers the next message.
- Every reply is charged to the Claude Console credit. Watch the balance in the first week.
- The prompt lives in each automation separately. A changed price or date must be changed in the Instagram, WhatsApp and Facebook automations.
- Read the conversations for the first few days and adjust the prompt to the questions that really arrive.
