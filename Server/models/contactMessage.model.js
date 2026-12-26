import { model, Schema } from 'mongoose';

/** What visitors send from the contact page, kept until a teacher deletes it. */
const contactMessageSchema = new Schema(
    { name: String, email: String, message: String },
    { timestamps: true }
);

const ContactMessage = model('ContactMessage', contactMessageSchema);

export default ContactMessage;
