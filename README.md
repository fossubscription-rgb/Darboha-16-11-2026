# SchoolNotify for Finland Oman School

This is the hosted upgrade of SchoolNotify V1.3 for Finland Oman School. It keeps the original sections: Dashboard, Student Database, Daily Attendance, Message Designer, Send Messages, Message History, WhatsApp Setup, and Settings.

## Access

The published portal uses Grok Build sign-in. Only signed-in staff can open student and parent records.

## Student import

Upload Excel or CSV with Student ID, Student Name, Grade, Section, Parent Name, Phone 1, and Phone 2. Preview the file before import. Update existing IDs, use Replace All Data, or Clear All Data. Both replace and clear ask for confirmation.

## WhatsApp

Sending uses the official WhatsApp Cloud API. Required secrets:

- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`

Map each message template to an approved Meta template before sending. If credentials are missing, the portal shows that WhatsApp is not configured and does not record a successful send.

## Local run

```bash
npm install
npm run dev
```

## Windows local installation

Use `INSTALL.txt` and `Install_SchoolNotify.bat`. The Windows package keeps this same portal, stores data under the local user profile, and does not change the published portal or its database. Installation does not send WhatsApp messages.

