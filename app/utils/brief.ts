// The least time a send shows as sending: on a fast connection it would otherwise flash past before it could be read.
// Started as sending starts, so a slow send is never held any longer.
export const briefSendingMinimum = () => wait(1500)
