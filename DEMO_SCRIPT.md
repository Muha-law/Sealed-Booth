# Demo script — 3 minutes

Site: https://muha-law.github.io/Sealed-Booth/
Narrator: AI voice (edge-tts, en-NG-AbeoNeural), not Muhammad. Pace: about 2.5 words a second. Each SAY block is sized to its slot; the word
count is in brackets. Labels in **bold** are exactly what appears on screen.

The story is a **fictional** Nigerian governorship election. Candidates,
parties and symbols are invented; no real party, politician or INEC mark
appears anywhere. Say "mock" or "demo" when you name the election.

## Before you record

- Open the site once and let **Home** load, so the first frame is not a
  spinner. Use a desktop window, 1440×900 or larger, zoomed to 110 %. (Or film
  on a phone: every screen is designed for one first.)
- Open https://explore.qore.network once and switch it to **Testnet** (top
  right). It opens on Mainnet, where none of Booth's transactions exist.
- Open these in background tabs, ready to switch to:
  - row 19 in PROOF.md, Booth.sol trustee 2 revealing its share:
    https://explore.qore.network/tx/E55392D749449AF9A2E0E96B2C6EB012092E003A40BA8BD16A60A472D6DC9354
  - the repository's PROOF.md, scrolled to the Booth.sol rows 18-20.
- **Every take that casts a vote uses one demo identity.** 31 are allowlisted
  for the mock election and the keeper keeps 8 ready, adding more when they run
  low. Rehearse up to **Check your vote** without pressing **Seal and cast my
  vote**, and cast only on takes you mean to keep.
- If Vote shows **All demo voters are busy**, the keeper is between runs. It
  runs hourly; or trigger it from the Actions tab (keeper → Run workflow).

---

## 0:00–0:20 · The problem

**SHOW:** **Home**, still. The headline **Your vote. Sealed for life.**

**SAY** [42 words]
> This is Booth, built by Muhammad, an engineer from Nigeria. In many elections, voters fear their
> vote can be seen or traced back to them. And encryption alone doesn't settle
> it: a ballot copied today can be read the day quantum computers arrive.

## 0:20–0:40 · What Booth is

**SHOW:** still **Home**. Point at the three steps: **You vote**, **Sealed on
your phone**, **Counted only after polls close**.

**SAY** [44 words]
> Booth locks your vote on your own phone. Nobody can open it before the polls
> close; only independent trustees together can count it. It runs on
> QoreChain: each vote is locked with ML-KEM-1024, signed with ML-DSA-87, and the
> trustees' keys are registered on chain.

## 0:40–1:40 · Live: thumbprint, confirm, seal, proof

**0:40 · DO:** click **Cast a demo vote**. Point at **Voting as public demo
identity #N**, then the ballot paper.

**SAY** [27 words]
> This is a mock governorship ballot: four fictional candidates, each with a
> party symbol. No wallet needed. You're lent a public demo identity, good for
> one vote.

**0:55 · DO:** tap the thumbprint box beside **Habibu Maikano**. Click **Review
my vote**. Hold on **Check your vote** for a beat, then click **Seal and cast my
vote** and let the five steps tick on camera.

**SAY** [33 words, while it seals and sends; then let the wait run silent]
> You thumbprint, then confirm. Now it's signed as an eligible voter and locked
> right here on this device, with quantum-safe encryption. Only the locked
> version is sent. Your choice never leaves this page.

**1:15 · DO:** **Your vote is sealed** appears. Open **See the proof**. Point at
**Ballot #N — inclusion check passed** and the two matching fingerprints. Click
**view on the explorer** for two seconds, then come back.

**SAY** [29 words]
> Sealed. The proof: your ballot number comes from your own transaction, and
> the fingerprint stored on chain matches what your phone locked. It reveals
> nothing about who you chose.

**1:30 · DO:** click **Results**. Point at the mock election's **sealed votes so
far**, then the **finished test election** totals, then **How do we know it's
honest?**

**SAY** [29 words]
> No totals for the mock election until the polls close: that is the point. This
> finished test election shows how counting works, and why the result can be
> trusted.

## 1:40–2:15 · Q-Day

**DO:** click **Q-Day**. Hold on the **SIMULATION** label and read it aloud.
Read the first line of the story. Then click **Fast-forward to 2040**.

**SAY** [24 words, before the click]
> A simulation, and it says so. It's 2040. Someone saved every locked ballot from
> a 2027 election, and now they own a quantum computer.

**SAY** [41 words, as the rows resolve]
> On the left, ballots locked the usual way break open, names and all: Chinedu
> voted Lantern Party. On the right, every Booth ballot stays locked. Those are
> the encryption library's own refusal codes, because the quantum-safe half of
> the key holds.

## 2:15–2:40 · We broke our own v1

**DO:** switch to the PROOF.md tab (Booth.sol rows 18-20), then to the explorer
tab for row 19.

**SAY** [61 words]
> Booth didn't get it right the first time. Its first contract, Booth dot sol, had
> trustees reveal their shares on chain so anyone could recount. Here's the
> transaction. Two shares rebuild the election key, so that election, Booth
> election two, is readable forever. It stays on chain. The live demo runs on
> a new contract, where shares never go public.

*(Booth.sol election 2 is contract `0x3270…`. The live demo is the mock
governorship, election 4 on Election.sol, `0xb7d5…`. Say "Booth dot sol" so the
two are not confused.)*

## 2:40–3:00 · Honest limits, proof, call to action

**DO:** switch back to **Home** and scroll to **Honest limits**, then to the
README's **Honest limitations** on GitHub.

**SAY** [48 words]
> Honest limits: Booth can't stop someone photographing their own screen, so on
> its own it doesn't stop vote buying. And two trustees together could see how
> people voted. It's written down, with a transaction for every claim. Open the
> site and seal a vote yourself. Booth, on QoreChain.

---

**Total spoken:** 378 words over 180 s, roughly 2.1 words a second. The live
segment (0:40–1:40) carries 118 words, about 47 s of speech, which leaves
roughly 13 s for the confirm step, the transaction wait and the explorer detour.
The 0:20 block's 44 words include ML-KEM-1024 and ML-DSA-87, which take longer
to say ("M-L-KEM ten twenty-four", "M-L-DSA eighty-seven"): about 50 spoken
words in 20 s, the script's 2.5-a-second pace.
