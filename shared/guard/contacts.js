// Web addresses and phone numbers in a text. A model writes them as easily as a figure, and nobody has checked them.

export const LINK = /(?:https?:\/\/|www\.)[^\s<>()[\]]+|(?<![\p{L}\p{N}@])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/giu;
// "nhs.uk/knee". The ending has small letters, or a missing space would make an address: "your knee.It is better".
export const BARE_LINK = /(?<![\p{L}\p{N}@./-])(?:[\p{L}\p{N}-]{2,}\.)+(?:com|org|net|info|gov|edu|eu|uk|de|es|fr|it|pl|pt|ro|tr|cn)(?![\p{L}\p{N}-])(?:\/[^\s<>()[\]]*)?/gu;
export const PHONE = /(?<![\p{L}\p{N}])(?:\+\d{1,3}|0)[\d\s().-]{8,16}\d(?![\p{L}\p{N}])/gu;
