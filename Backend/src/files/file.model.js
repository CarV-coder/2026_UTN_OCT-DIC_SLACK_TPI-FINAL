import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema({

    url: {
        type: String,
        required: true
    },

    name: {
        type: String,
        required: true
    },

    type: {
        type: String,
        required: true
    },

    format: String,

    size: Number,

    publicId: {
        type: String,
        required: true
    },

    resourceType: {
        type: String,
        required: true
    }

}, { _id: true });

export default attachmentSchema;