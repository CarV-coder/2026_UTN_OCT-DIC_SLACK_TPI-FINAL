import Channel from "../models/channel.model.js"
import { escapeRegex } from "../utils/regex.util.js"

class ChannelRepository {
    async createChannel(name, description, workspace_id) {
        return await Channel.create({
            name,
            description,
            fk_id_espacio_trabajo: workspace_id
        })
    }

    async getById(channel_id) {
        return await Channel.findById(channel_id)
    }

    async getByNameAndWorkspaceId(name, workspace_id) {
        return await Channel
            .findOne({
                name,
                fk_id_espacio_trabajo: workspace_id
            })
            .collation({ locale: 'en', strength: 2 })
    }

    async deleteById(channel_id) {
        return await Channel.findByIdAndDelete(channel_id)
    }

    async deleteAllByWorkspaceId(workspace_id) {
        return await Channel.deleteMany({ fk_id_espacio_trabajo: workspace_id })
    }

    async updateById(channel_id, update_data) {
        return await Channel.findByIdAndUpdate(
            channel_id,
            update_data,
            { returnDocument: 'after', runValidators: true }
        )
    }

    async getAllChannelsByWorkspaceId(workspace_id) {
        return await Channel.find({ fk_id_espacio_trabajo: workspace_id }).lean()
    }

    async getBySearchTerm(term, workspace_id) {
        const filter = {
            name: {
                $regex: escapeRegex(term),
                $options: 'i'
            }
        }
        if (workspace_id) {
            filter.fk_id_espacio_trabajo = workspace_id
        }
        return await Channel.find(filter).limit(5).lean()
    }
}
const channel_repository = new ChannelRepository()
export default channel_repository
