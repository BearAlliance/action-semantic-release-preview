import * as core from "@actions/core";
import * as github from "@actions/github";

export async function run(semanticReleaseModule?: any) {
  try {
    const semanticRelease =
      semanticReleaseModule || (await import("semantic-release")).default;
    const githubToken = core.getInput("github-token");
    const branchesInput = core.getInput("branches");
    const pluginsInput = core.getInput("plugins");

    const context = github.context;
    if (context.eventName !== "pull_request" || !context.payload.pull_request) {
      core.setFailed("This action only runs on pull_request events.");
      return;
    }

    const prNumber = context.payload.pull_request.number;
    const repoOwner = context.repo.owner;
    const repoName = context.repo.repo;

    const options = {
      dryRun: true,
      branches: branchesInput
        ? branchesInput.split(",").map((s) => s.trim())
        : undefined,
      plugins: pluginsInput
        ? pluginsInput.split(",").map((s) => s.trim())
        : [
            "@semantic-release/commit-analyzer",
            "@semantic-release/release-notes-generator",
          ],
    };

    // semantic-release requires GITHUB_TOKEN environment variable
    process.env.GITHUB_TOKEN = githubToken;

    const result = await semanticRelease(options);

    if (!result) {
      core.info("No release planned.");
      await postComment(
        githubToken,
        repoOwner,
        repoName,
        prNumber,
        "No release is planned from these changes.",
      );
      return;
    }

    const { nextRelease } = result;
    const commentBody = `## 🚀 Semantic Release Preview
  
**Next Version:** ${nextRelease.version} (${nextRelease.type})

### Release Notes
${nextRelease.notes}
`;

    await postComment(githubToken, repoOwner, repoName, prNumber, commentBody);
    core.info(`Successfully posted preview for version ${nextRelease.version}`);
  } catch (error: any) {
    core.setFailed(error.message);
  }
}

export async function postComment(
  token: string,
  owner: string,
  repo: string,
  prNumber: number,
  body: string,
) {
  const octokit = github.getOctokit(token);

  const header = "<!-- semantic-release-preview-action -->";
  const fullBody = `${header}\n${body}`;

  const { data: comments } = await octokit.rest.issues.listComments({
    owner,
    repo,
    issue_number: prNumber,
  });

  const existingComment = comments.find((c) => c.body?.includes(header));

  if (existingComment) {
    await octokit.rest.issues.updateComment({
      owner,
      repo,
      comment_id: existingComment.id,
      body: fullBody,
    });
  } else {
    await octokit.rest.issues.createComment({
      owner,
      repo,
      issue_number: prNumber,
      body: fullBody,
    });
  }
}

// @ts-ignore
if (require.main === module) {
  run();
}
