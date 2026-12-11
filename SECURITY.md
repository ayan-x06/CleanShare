# Security Policy

## Supported versions

Only the latest code on the default branch is currently supported. No separate release or long-term support schedule is defined.

## Reporting a vulnerability

- Do not post credentials, real transcripts, personal information, or exploit details in a public issue.
- If GitHub private vulnerability reporting is enabled for the repository, use it to send a private report.
- If private reporting is unavailable, open a public issue asking for a private contact channel. Do not include technical details until a private channel is arranged.
- Use fictional data in reproduction steps. Include the affected commit or version, browser and operating system, concise steps to reproduce, and the possible impact.

Please do not attach a real chat transcript, API key, token, or other personal data to a report.

There is no guaranteed response time or bug bounty program.

## Security notes

CleanShare processes imported text in the browser and does not send it to an application backend. Pattern detection can miss sensitive details or flag harmless text; it is not a security boundary and does not guarantee a transcript is safe to share. Review matches and the cleaned preview before sharing.