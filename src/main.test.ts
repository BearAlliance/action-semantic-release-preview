import { run } from "./main";
import * as core from "@actions/core";
import * as github from "@actions/github";

jest.mock("@actions/core");
jest.mock("@actions/github");

describe("Semantic Release Preview", () => {
  let octokit: any;
  let mockSemanticRelease: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockSemanticRelease = jest.fn();

    octokit = {
      rest: {
        issues: {
          listComments: jest.fn().mockResolvedValue({ data: [] }),
          createComment: jest.fn().mockResolvedValue({}),
          updateComment: jest.fn().mockResolvedValue({}),
        },
      },
    };
    (github.getOctokit as jest.Mock).mockReturnValue(octokit);

    (github as any).context = {
      eventName: "pull_request",
      payload: {
        pull_request: {
          number: 123,
        },
      },
      repo: {
        owner: "owner",
        repo: "repo",
      },
    };

    (core.getInput as jest.Mock).mockImplementation((name: string) => {
      if (name === "github-token") return "fake-token";
      return "";
    });
  });

  it("fails if not a pull request", async () => {
    (github as any).context.eventName = "push";

    await run(mockSemanticRelease);

    expect(core.setFailed).toHaveBeenCalledWith(
      "This action only runs on pull_request events.",
    );
  });

  it("posts a comment when a release is planned", async () => {
    mockSemanticRelease.mockResolvedValue({
      nextRelease: {
        version: "1.1.0",
        type: "minor",
        notes: "These are the release notes.",
      },
    });

    await run(mockSemanticRelease);

    expect(octokit.rest.issues.createComment).toHaveBeenCalledWith(
      expect.objectContaining({
        issue_number: 123,
      }),
    );
    const callBody = octokit.rest.issues.createComment.mock.calls[0][0].body;
    expect(callBody).toContain("Next Version:** 1.1.0");
  });

  it("updates an existing comment", async () => {
    octokit.rest.issues.listComments.mockResolvedValue({
      data: [
        {
          id: 456,
          body: "<!-- semantic-release-preview-action --> previous content",
        },
      ],
    });

    mockSemanticRelease.mockResolvedValue({
      nextRelease: {
        version: "1.2.0",
        type: "minor",
        notes: "Updated notes.",
      },
    });

    await run(mockSemanticRelease);

    expect(octokit.rest.issues.updateComment).toHaveBeenCalledWith(
      expect.objectContaining({
        comment_id: 456,
      }),
    );
    const callBody = octokit.rest.issues.updateComment.mock.calls[0][0].body;
    expect(callBody).toContain("Next Version:** 1.2.0");
  });

  it("informs when no release is planned", async () => {
    mockSemanticRelease.mockResolvedValue(false);

    await run(mockSemanticRelease);

    expect(octokit.rest.issues.createComment).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.stringContaining("No release is planned"),
      }),
    );
  });
});
