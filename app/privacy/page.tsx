import Link from "next/link";

const sectionHeading = { fontSize: "1.25rem", fontWeight: "600", marginBottom: "0.5rem", color: "var(--color-text)" };
const bodyText = { color: "var(--color-muted)", lineHeight: "1.7" };
const listStyle = { ...bodyText, paddingLeft: "1.25rem", marginTop: "0.5rem", listStyleType: "disc" };
const linkStyle = { color: "var(--color-accent)", textDecoration: "underline" };

export default function Privacy() {
  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", padding: "4rem 1.5rem" }}>
      <h1 style={{ fontSize: "2.5rem", fontWeight: "700", marginBottom: "0.5rem", color: "var(--color-text)", textAlign: "center" }}>
        Privacy Policy
      </h1>
      <p style={{ ...bodyText, textAlign: "center", marginBottom: "2.5rem" }}>Last updated: December 21, 2026</p>

      <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
        <section>
          <h2 style={sectionHeading}>Who I am</h2>
          <p style={bodyText}>
            NeuroContext is a personal project run by me, Harry Yu. It is available as a website at neurocontext.app and as a Chrome extension. For privacy questions or requests, contact me{" "}
            <a href="mailto:harry23yu@gmail.com" style={linkStyle}>here</a>.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>Information I collect</h2>
          <p style={bodyText}>
            <strong>Account information.</strong> If you sign up, I collect your email address, which must be a gmail.com address. I store your password only as a one-way hash, never in plain text. I also store a hashed version of your email verification code, when it was sent and verified, and your plan and history settings.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>Text you submit.</strong> When you paste text, add optional context, or upload a PDF, I process that content to generate explanations, summaries, and key points. For PDFs, I extract the text on my server and then discard the file itself.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>Saved history.</strong> Signed-in users can keep a history of their submissions and results. Anonymous visitors do not have history saved.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>Payment information.</strong> Payments are handled by Stripe. I do not see or store your card number. I store your Stripe customer and subscription IDs, your plan, your subscription status, and when your current billing period ends.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>Usage and technical information.</strong> I keep credit usage counts per week for accounts and for anonymous visitors. To limit abuse by anonymous visitors, I also keep a weekly count tied to a keyed hash of your IP address. I do not store your IP address itself in that count. My hosting provider keeps standard server logs, which can include technical details such as IP address, browser type, and the pages requested.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>The Chrome extension</h2>
          <p style={bodyText}>
            The NeuroContext Chrome extension lets you analyze text on the pages you visit, in the extension popup, and in PDFs. This section explains what it does with your information. Everything else in this policy applies to the extension too.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>What it reads on web pages.</strong> To show its small highlight button, the extension runs on the pages you visit (Chrome calls this permission &ldquo;read and change all your data on all websites&rdquo;). It only checks whether you have selected text, and that check happens inside your browser. The text you highlight is not sent to me, stored, or logged unless you choose to analyze it. The extension does not collect your browsing history, the addresses of the pages you visit, or the rest of the content of those pages.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>Google Docs.</strong> Google Docs draws its text on a canvas instead of ordinary page text, so on Google Docs the extension works out what you selected by looking at the highlighted part of the document on your screen. This also happens inside your browser, and nothing is sent to me unless you choose to analyze the text.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>What is sent when you analyze.</strong> When you press Analyze, the extension sends me the text in the box (which you can edit first), the optional note about where the text is from, or the PDF you chose. I process it the same way as on the website and send it to Anthropic to generate the results, as described above. For &ldquo;Analyze the PDF in this tab,&rdquo; the extension downloads the PDF in your browser and uploads the file. I do not receive the address of the tab, I extract the text and discard the file, and I do not use or store its file name.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>Your account and credits.</strong> The extension uses the same login as the website. If you are signed in on neurocontext.app, you are signed in in the extension, and logging out in either place logs you out of both. The extension never sees or stores your password. It also uses the same credits as the website. Analyses you run while signed in are saved to your history, the same as on the website, and analyses run without an account are not saved.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>What it keeps on your device.</strong> The extension does not save your text or results in your browser. The only data it relies on is the website&rsquo;s cookies described below.
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>Permissions.</strong> The extension asks for access to neurocontext.app (to send your requests and use your login), access to the sites you visit (to show the highlight button when you select text), and access to the active tab when you click the extension icon (to read a PDF open in that tab).
          </p>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            <strong>How I use this data.</strong> I use the information the extension sends only to provide NeuroContext&rsquo;s features: analyzing your text, tracking credits, and saving your history. I do not sell it, I do not use it for advertising, and I do not use it for anything unrelated to the extension. I only look at submitted text when it is needed to fix a problem, prevent abuse, or comply with the law.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>How I use information</h2>
          <p style={bodyText}>
            I use your information to provide NeuroContext, track your credits, save and display your history, process payments, send verification codes, prevent abuse, fix problems, and respond to your messages.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>Service providers</h2>
          <p style={bodyText}>
            I share information only with the services needed to run NeuroContext:
          </p>
          <ul style={listStyle}>
            <li><strong>Anthropic</strong>: receives the text you submit so it can generate explanations and summaries. Under Anthropic&rsquo;s current policy, it deletes this input and the generated output within 30 days. It may keep them longer if needed to enforce its usage policy (up to 2 years for content its safety systems flag) or to comply with the law.</li>
            <li><strong>Vercel</strong>: hosts the website and runs my server code.</li>
            <li><strong>Supabase</strong>: stores account data and saved history.</li>
            <li><strong>Stripe</strong>: processes subscription payments.</li>
            <li><strong>Resend</strong>: sends verification code emails.</li>
          </ul>
          <p style={{ ...bodyText, marginTop: "0.75rem" }}>
            I do not sell your personal information, and I do not use it for advertising.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>Cookies</h2>
          <p style={bodyText}>
            I use two cookies, and the extension uses the same ones when it talks to neurocontext.app. One keeps you signed in (a session cookie that lasts up to 7 days). The other gives anonymous visitors a random ID so I can track their weekly credits. I do not use advertising or third-party tracking cookies.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>How long I keep information</h2>
          <p style={bodyText}>
            I keep account information and saved history until you delete them. Depending on your plan, older history may be blurred on the history page, but it is still kept. When you delete your account, I remove your account, your saved history, and your credit records from my database. I keep your email address on a block list so it cannot be used to create a new account. Backups and provider logs may keep copies for up to 30 days after deletion, and text already sent to Anthropic is handled under its retention policy described above.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>Your choices</h2>
          <p style={bodyText}>
            You can view and delete your history and delete your account from your account page. You can also contact me to ask what information I hold about you, to request a correction, or to request deletion. Depending on where you live, you may have additional rights under local privacy laws, and I will respond to requests from anywhere in the world.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>International users</h2>
          <p style={bodyText}>
            NeuroContext is run from the United States, and my service providers process information in the United States and other countries. If you use NeuroContext from outside the United States, your information will be transferred to and processed in those countries.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>Children</h2>
          <p style={bodyText}>
            NeuroContext is designed for people 13 and older, including teens and adults who are learning English. I do not knowingly collect personal information from children under 13. Free features can be used without an account. If you are a parent or guardian and believe your child under 13 has created an account, contact me at{" "}
            <a href="mailto:harry23yu@gmail.com" style={linkStyle}>harry23yu@gmail.com</a> and I will delete it and its data promptly.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>Security</h2>
          <p style={bodyText}>
            I use reasonable safeguards, including hashed passwords and signed session cookies. No online service can be completely secure, so I cannot guarantee that your information will never be accessed without authorization.
          </p>
        </section>

        <section>
          <h2 style={sectionHeading}>Changes to this policy</h2>
          <p style={bodyText}>
            I may update this policy from time to time. The date at the top shows when it was last updated. If I make significant changes, I will say so on this site.
          </p>
        </section>
      </div>

      <p style={{ marginTop: "3rem", color: "var(--color-muted)", textAlign: "center" }}>
        <Link href="/" style={linkStyle}>
          Back to home
        </Link>
      </p>
    </div>
  );
}
