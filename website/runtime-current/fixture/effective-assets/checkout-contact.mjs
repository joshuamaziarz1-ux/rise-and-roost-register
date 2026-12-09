import {bound,pathValue,setText,sourceConcat,sourceAlias,sourceString} from './visual-source.mjs';
import{rrMessage}from'./website-content.mjs';
// Order contact details are required independently of membership and email consent.
export function checkoutContact(input) {
  const text = key => typeof input?.[key] === 'string' ? input[key].trim() : '';
  const contact = { name: text('name'), email: text('email').toLowerCase(), phone: text('phone') };
  const errors = {};
  if (!contact.name || contact.name.length > 80 || /[\x00-\x1f\x7f]/.test(contact.name))
    errors.name = 'Please enter your name (up to 80 characters) so we know who your order is for.';
  if (contact.email.length > 254 || contact.email.split('@')[0].length > 64 ||
      !/^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/.test(contact.email))
    errors.email = 'Please enter a valid email address, like you@example.com.';
  const digits = contact.phone.replace(/\D/g, '');
  if (contact.phone.length > 32 || !/^\+?[\d(][\d ().-]*$/.test(contact.phone) || digits.length < 7 || digits.length > 15 ||
      !/^[^()]*([(][^()]+[)][^()]*)?$/.test(contact.phone))
    errors.phone = 'Please enter a valid phone number with 7 to 15 digits. Spaces, +, parentheses and dashes are welcome.';
  return { contact, errors };
}
