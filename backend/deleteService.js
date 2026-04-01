async function deleteVideo(sqlQuery) {
    if (typeof sqlQuery !== "string" || sqlQuery.trim().length === 0) {
        return { success: false, message: "Provide a non-empty DELETE query." };
    }

    const match = sqlQuery.trim().match(/^DELETE FROM videos WHERE post_id = (\d+);?$/i);
    if (!match) {
        return { success: false, message: "Invalid DELETE query format." };
    }

    const postId = parseInt(match[1], 10);
    if (!Number.isInteger(postId) || postId <= 0) {
        return { success: false, message: "Post ID must be a positive integer." };
    }

    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            "DELETE FROM videos WHERE post_id = :postId",
            { postId },
            { autoCommit: true }
        );

        if (result.rowsAffected === 0) {
            return { success: false, message: `No video found with Post ID ${postId}.` };
        }

        return { success: true, message: `Video with Post ID ${postId} deleted successfully.` };
    }).catch(() => {
        return { success: false, message: "Unable to reach the database for delete." };
    });
}

module.exports = {
    deleteVideo
};
