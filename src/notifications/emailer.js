export const sentEmails = [];

const emailer = {
  send(to, subject, text) {
    sentEmails.push({ to, subject, text });
  },
};

export default emailer;
