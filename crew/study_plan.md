## 📅 3‑Day Study Plan – Operating System (OS) Security  

| Day | Goal | Activities | Time Estimate |
|-----|------|------------|---------------|
| **Day 1** | **Grasp the big picture** – why OS security matters and the basic security goals. | 1. **Read** the introductory paragraph (the first bullet) and write a 3‑sentence summary in your own words.<br>2. **Watch** a 10‑minute video on “OS security fundamentals” (e.g., any reputable CS YouTube channel).<br>3. **Create** a simple mind‑map that links: *hardware sharing → need for protection → common attacks (unauthorized access, code tampering, spoofing).*<br>4. **Quiz yourself** with 2‑3 flashcards: “What is the main purpose of an OS?” / “Name three typical attacks on an OS.” | 1 h |
| **Day 2** | **Learn the three core mechanisms** – Access Control, Authentication, Cryptographic Usage. | 1. **Read** the “Main elements of OS security” bullet.<br>2. **Define** each term in one sentence and give a real‑world example (e.g., file permissions for Access Control).<br>3. **Practice**: on a Linux/macOS/Windows machine, locate where you can see file permissions (e.g., `ls -l` on Linux) and change one file’s permission safely.<br>4. **Watch** a short demo on password hashing or disk encryption (5‑7 min).<br>5. **Write** a 5‑bullet cheat‑sheet you can stick on your desk. | 1.5 h |
| **Day 3** | **Understand limitations & the need for extra safeguards** – OS complexity, privilege levels, isolation problems, and application‑level security. | 1. **Read** the “Problems with operating systems” and “Limitation of commercial operating systems” bullets.<br>2. **Summarize** (≈150 words) why a “highly secure OS is necessary but not sufficient.”<br>3. **Case study**: Look up a recent OS‑related breach (e.g., a privilege‑escalation bug). Write 2‑3 sentences on how the OS flaw allowed the attack and what the application could have done to limit damage.<br>4. **Discussion** (with a study buddy or in a forum): *If an OS only has two privilege levels, how could you design a safer system?*<br>5. **Review** the 5‑question quiz below – try to answer without looking at notes, then check your answers. | 2 h |

> **Tip:** After each day, spend 5 minutes reviewing the previous day’s notes. Repetition helps the concepts stick!  

---

## 📝 5‑Question Quiz – OS Security  

| # | Question | Answer |
|---|----------|--------|
| 1 | **Why does an operating system need to protect applications and data from attacks like unauthorized access, code tampering, and spoofing?** | Because the OS is the common layer that lets many applications share the same hardware. If one app can read or modify another’s data or code, the whole system’s confidentiality, integrity, and availability are compromised. |
| 2 | **Match each OS‑security element with its primary purpose:** <br>• Access Control <br>• Authentication <br>• Cryptographic Usage | • **Access Control** – decides *who* can access *what* (e.g., file permissions). <br>• **Authentication** – verifies *who* you are (e.g., username + password). <br>• **Cryptographic Usage** – protects data by making it unreadable to unauthorized parties (e.g., encryption, hashing). |
| 3 | **What is a major limitation of most commercial operating systems regarding privilege levels?** | They usually provide only two levels: a fully privileged (administrator/root) level and a completely unprivileged (regular user) level, leaving no fine‑grained middle ground. |
| 4 | **Explain in one sentence why a “highly secure OS” is not enough for overall system security.** | Even with a secure OS, vulnerable or malicious applications can still compromise data or other apps, so each application often needs its own security controls. |
| 5 | **Give one example of how a compromised application can affect the physical platform or other apps, even if the OS tries to isolate them.** | If an app exploits a bug that lets it escape its sandbox (e.g., a privilege‑escalation vulnerability), it can gain higher rights, modify system files, and thereby affect other applications and the underlying hardware. |

*Check your answers against the table above. If any look unfamiliar, revisit the relevant day’s notes.* 🎓