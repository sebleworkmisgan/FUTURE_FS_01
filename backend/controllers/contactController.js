
const Contact = require("../models/contact");

// Submit a contact message
const createContact = async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;

        if (!name || !email || !subject || !message) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const newContact = await Contact.create({
            name,
            email,
            subject,
            message
        });

        return res.status(201).json({
            success: true,
            message: "Your message was sent successfully!",
            contact: newContact
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to send your message."
        });
    }
};

// Get all contact messages (Admin only)
const getAllContacts = async (req, res) => {
    try {
        const contacts = await Contact.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: contacts.length,
            contacts
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve contact messages."
        });
    }
};

// Get one contact message (Admin only)
const getContactById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!Contact.schema.path("_id").instance ||
            !require("mongoose").isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid message ID."
            });
        }

        const contact = await Contact.findById(id);

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: "Contact message not found."
            });
        }

        return res.status(200).json({
            success: true,
            contact
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve contact message."
        });
    }
};

// Mark a contact message as read (Admin only)
const markContactAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!require("mongoose").isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid message ID."
            });
        }

        const contact = await Contact.findByIdAndUpdate(
            id,
            { isRead: true },
            { new: true, runValidators: true }
        );

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: "Contact message not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Message marked as read.",
            contact
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to mark message as read."
        });
    }
};

module.exports = {
    createContact,
    getAllContacts,
    getContactById,
    markContactAsRead
};
