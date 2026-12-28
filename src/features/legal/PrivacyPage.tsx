import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout, { DraftNotice, PageHeading } from './PublicLayout';
import { Blank } from './Blank';
import { SITE, siteHasBlanks } from '@/shared/site';

/*
 * Plain-language privacy policy, written from what the code does today
 * (Dec 2026). When a feature starts collecting or sharing something new,
 * update the matching section here and the App Store privacy label.
 */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10 first:mt-0">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-fg [&_li]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
    </section>
  );
}

const owner = <Blank value={SITE.ownerName} label="OWNER OR COMPANY NAME" />;
const email = SITE.contactEmail
  ? <a href={`mailto:${SITE.contactEmail}`} className="font-medium text-brand hover:underline">{SITE.contactEmail}</a>
  : <Blank value={null} label="CONTACT EMAIL" />;

export default function PrivacyPage() {
  return (
    <PublicLayout>
      {siteHasBlanks && <DraftNotice />}
      <PageHeading
        title="Privacy Policy"
        subtitle={<>Effective <Blank value={SITE.privacyEffectiveDate} label="EFFECTIVE DATE" /></>}
      />

      <Section title="The short version">
        <ul>
          <li>We collect what you give us to track your money, and only what the app needs to work.</li>
          <li>We don’t sell your data, show ads or use tracking tools.</li>
          <li>Other people see you only by your @username. They never see your name, email or spending.</li>
          <li>Some features send data to the companies that power them, like OpenAI for the assistant and Plaid for bank connections. Those are listed below.</li>
          <li>You can delete your account and everything in it from Settings at any time.</li>
        </ul>
      </Section>

      <Section title="Who we are">
        <p>Ledgerly is run by {owner}. If you have a question about your data, email us at {email}.</p>
      </Section>

      <Section title="What we collect">
        <p><strong>Your account.</strong> Your name and email address. If you sign up with a password, we store only a scrambled version of it (a hash), never the password itself. If you sign in with Google, Google shares your name, email address and profile picture with us.</p>
        <p><strong>The money details you add.</strong> Each expense, refund or income entry you save: its title, amount, date and category. We also keep the budgets you set and the monthly take-home pay you enter.</p>
        <p><strong>Bank connections, if you choose to connect one.</strong> We use Plaid to connect to your bank. You sign in to your bank through Plaid, so we never see your bank username or password. We store your bank’s name, a key from Plaid that lets us fetch new transactions (kept encrypted), and the transactions we bring in. We don’t store card numbers or bank account numbers.</p>
        <p><strong>Receipt photos.</strong> When you scan a receipt, the photo is sent to OpenAI to read the store, amount and date. We don’t keep the photo after it’s read.</p>
        <p><strong>Bank statement files.</strong> When you import a statement, the file is read on your own device. Only the rows you choose to import are sent to us and saved as entries.</p>
        <p><strong>Assistant chats.</strong> When you ask the assistant something, your message and the recent conversation are sent to OpenAI, along with the spending details the assistant looks up to answer (like titles, amounts, dates and categories). We don’t save your chat history on our servers.</p>
        <p><strong>Deals you share.</strong> Deals, photos and replies you post on the Deals board can be seen by everyone signed in to Ledgerly, with your @username. Your spending, email and other details are never shown. To keep the board safe, the text of each deal and reply is sent to OpenAI to check it against the board’s rules. Photos are stored with the deal. Saves and blocks are private to you.</p>
        <p><strong>Your username.</strong> Every account gets an @username, made from your name or email when you join. You can change it, once every 30 days. It’s public to other Ledgerly users: they see it on your posts and comments, in search and in chats, in place of your name. Nobody else sees your name or email.</p>
        <p><strong>Friends and follows.</strong> We keep the friend requests you send and get, the people you’re friends with, who you follow and who follows you, and anyone you block. Your follower and following counts and lists can be seen by other signed-in users. Blocking someone ends the friendship, removes follows both ways and stops them from finding you, following you, adding you or messaging you. They aren’t told.</p>
        <p><strong>Messages.</strong> Only friends can message each other. We store each message (its text, any deal you shared in it, and when it was sent) and how far each of you has read, so the chat shows on both your devices. Message text is encrypted before it’s saved, with a key kept only on our server, so a copy of the database alone can’t be read. Messages aren’t end-to-end encrypted, which means our server can still decrypt them. They aren’t sent to OpenAI or any other AI service. If you report a message, we keep the report and the reason, and someone reviewing it may read that message.</p>
        <p><strong>Security records.</strong> To protect your account we keep sign-in sessions, password reset requests, and a count of failed sign-ins so we can lock an account after too many tries. We use your IP address for a short time to limit how fast requests come in, and we don’t save it with your account.</p>
      </Section>

      <Section title="What stays on your device">
        <p>Your browser keeps a few things so the app works between visits: your sign-in session, your light or dark mode choice, your display name, your take-home pay and which budget alerts you’ve already seen. Signing out clears your session and name. We don’t use advertising or tracking cookies.</p>
      </Section>

      <Section title="How we use it">
        <ul>
          <li>To show your spending, budgets and charts.</li>
          <li>To answer your questions in the assistant and read your receipts.</li>
          <li>To show your @username, deliver your messages and handle reports and blocks.</li>
          <li>To bring in transactions from a bank you connected.</li>
          <li>To send emails you need, like password reset links.</li>
          <li>To keep your account secure and the service running.</li>
        </ul>
        <p>We don’t sell your data, share it for advertising, or use it to train AI models.</p>
      </Section>

      <Section title="Companies that help run Ledgerly">
        <p>We share data only with the services below, only for the job listed, and each has its own privacy policy.</p>
        <ul>
          <li><strong>OpenAI</strong> reads receipt photos, answers assistant questions and checks deals and replies posted on the Deals board.</li>
          <li><strong>Plaid</strong> connects your bank and sends us your transactions, only if you connect one.</li>
          <li><strong>Google</strong> handles “Sign in with Google” if you use it, and serves the font this site uses, which means your browser contacts Google when pages load.</li>
          <li><strong><Blank value={SITE.emailProvider} label="EMAIL PROVIDER" /></strong> sends our emails, so it gets your email address and the message.</li>
          <li><strong>Vercel</strong> hosts the website, <strong>Render</strong> runs our server, and <strong><Blank value={SITE.databaseHost} label="DATABASE HOST" /></strong> stores the database. Like most hosts, they may keep short-term logs such as IP addresses.</li>
        </ul>
        <p>We may also share data if the law requires it.</p>
      </Section>

      <Section title="How we protect it">
        <ul>
          <li>Data moves between your device and our servers over an encrypted connection (HTTPS).</li>
          <li>Passwords are stored as one-way hashes.</li>
          <li>Bank connection keys are encrypted before they’re saved.</li>
          <li>Sign-in and reset links are stored as hashes, and they expire.</li>
        </ul>
        <p>No system is perfectly secure, but we work to keep your data safe.</p>
      </Section>

      <Section title="How long we keep it">
        <p>We keep your data while you have an account. When you delete your account, we delete your entries, budgets, bank connections and sessions, and we tell Plaid to end our access to your bank. We also delete your @username, friends, friend requests, follows, blocks and every chat you were in, including the other person’s copy of those chats and any reports on them. Your old username becomes free for someone else to pick.</p>
        <p>If you remove a friend, your chat history with them stays, but neither of you can send new messages.</p>
      </Section>

      <Section title="Your choices">
        <ul>
          <li>Edit your name, @username and entries any time in the app.</li>
          <li>Remove a friend, block someone or report a message from the Friends and Messages pages.</li>
          <li>Disconnect a bank in <Link to="/settings" className="font-medium text-brand hover:underline">Settings</Link>.</li>
          <li>Delete your account in Settings. This can’t be undone.</li>
          <li>Ask us for a copy of your data, or ask any other question, at {email}.</li>
        </ul>
      </Section>

      <Section title="Children">
        <p>Ledgerly isn’t meant for anyone under <Blank value={SITE.minimumAge} label="MINIMUM AGE" />. If you think a child has made an account, email us and we’ll delete it.</p>
      </Section>

      <Section title="Changes to this policy">
        <p>If we change how we handle your data, we’ll update this page and the date at the top. For bigger changes, we’ll let you know in the app or by email.</p>
      </Section>

      <Section title="Contact">
        <p>Questions or requests: {email}.</p>
      </Section>
    </PublicLayout>
  );
}
