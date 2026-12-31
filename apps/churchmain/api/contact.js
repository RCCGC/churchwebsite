import {
  cleanMultiline,
  EMAIL_MAX_LENGTH,
  escapeHtml,
  findOverlongField,
  guardRequest,
  isValidEmail,
  json,
  NOT_CONFIGURED_MESSAGE,
  parseBody,
  stripControlChars,
} from "@churchwebsite/forms";
import { deliverSubmission } from "./_delivery.js";

// Keep these in step with the topic choices in enquiry-form.astro
const ALLOWED_TOPICS = new Set([
  "General question",
  "Planning a visit",
  "Joining a ministry or team",
  "Pastoral care",
  "Events and programs",
]);
const DEFAULT_TOPIC = "General enquiry";
const SUCCESS_MESSAGE =
  "Thank you! Your message has been sent to the Cornerstone team. We’ll reply to you by email.";

export default {
  async fetch(request) {
    const blocked = guardRequest(request, "contact");
    if (blocked) return blocked;

    const body = await parseBody(request);
    if (!body) {
      return json({ ok: false, error: "Invalid request payload." }, 400);
    }

    // Quietly ignore bot honeypot submissions
    if (stripControlChars(body.website)) {
      return json({ ok: true, message: SUCCESS_MESSAGE }, 200);
    }

    const rawTopic = stripControlChars(body.topic);
    const topic = ALLOWED_TOPICS.has(rawTopic) ? rawTopic : DEFAULT_TOPIC;
    const fullname = stripControlChars(body.fullname);
    const email = stripControlChars(body.email).toLowerCase();
    const phone = stripControlChars(body.phone);
    const message = cleanMultiline(body.message);

    // Keep these limits in step with the maxlength attributes in enquiry-form.astro
    const tooLong = findOverlongField([
      [fullname, "Your name", 140],
      [email, "Your email address", EMAIL_MAX_LENGTH],
      [phone, "Your phone number", 40],
      [message, "Your message", 4000],
    ]);
    if (tooLong) {
      return json({ ok: false, code: "FIELD_TOO_LONG", error: tooLong }, 400);
    }

    if (!fullname) {
      return json({ ok: false, error: "Please enter your name." }, 400);
    }
    if (!isValidEmail(email)) {
      return json({ ok: false, error: "Please enter a valid email address." }, 400);
    }
    if (!message) {
      return json({ ok: false, error: "Please enter your message." }, 400);
    }

    const lines = [
      "New message from the Church website",
      "",
      `Topic: ${topic}`,
      `Name: ${fullname}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : null,
      "",
      "Message:",
      message,
    ].filter((line) => line !== null);

    const html = `
      <p><strong>New message from the Church website</strong></p>
      <p>
        <strong>Topic:</strong> ${escapeHtml(topic)}<br />
        <strong>Name:</strong> ${escapeHtml(fullname)}<br />
        <strong>Email:</strong> ${escapeHtml(email)}<br />
        ${phone ? `<strong>Phone:</strong> ${escapeHtml(phone)}<br />` : ""}
      </p>
      <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
    `.trim();

    const result = await deliverSubmission({
      subject: `${topic} — ${fullname}`,
      replyTo: email,
      text: lines.join("\n"),
      html,
    });

    if (!result.ok) {
      if (result.code === "NOT_CONFIGURED") {
        return json({ ok: false, code: "NOT_CONFIGURED", error: NOT_CONFIGURED_MESSAGE }, 503);
      }
      return json(
        {
          ok: false,
          code: "DELIVERY_FAILED",
          error:
            "We couldn’t send your message right now. Please try again or email connect@rccgcornerstonesk.ca directly.",
        },
        502,
      );
    }

    return json({ ok: true, message: SUCCESS_MESSAGE }, 200);
  },
};
