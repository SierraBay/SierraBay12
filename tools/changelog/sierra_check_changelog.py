"""
DO NOT MANUALLY RUN THIS SCRIPT.
---------------------------------

Expected envrionmental variables:
-----------------------------------
GITHUB_REPOSITORY: Github action variable representing the active repo (Action provided)
BOT_TOKEN: A repository account token, this will allow the action to push the changes (Action provided)
GITHUB_EVENT_PATH: path to JSON file containing the event info (Action provided)
"""
import os
import re
from pathlib import Path
from ruamel import yaml
from github import Github, Auth
import json

CL_BODY = re.compile(r"(:cl:|🆑)\s*(.*)?\n((.|\n)+?)\n\/(:cl:|🆑)", re.MULTILINE)
CL_SPLIT = re.compile(r"(^\w+):\s+(\S.+)", re.MULTILINE)

# Blessed is the GoOnStAtIoN birb ZeWaKa for thinking of this first
repo = os.getenv("GITHUB_REPOSITORY")
token = os.getenv("BOT_TOKEN")
event_path = os.getenv("GITHUB_EVENT_PATH")

with open(event_path, 'r') as f:
    event_data = json.load(f)

auth = Auth.Token(token)
git = Github(auth=auth)
repo = git.get_repo(repo)
pr = repo.get_pull(event_data['number'])

# pull_request runs from forks get a read-only token, so they only validate.
# Labelling is done by check_changelog_labels.yml, which has a write token.
CHECK_ONLY = os.getenv("CL_MODE", "check") != "label"


def update_labels(remove=(), add=()):
    if CHECK_ONLY:
        return
    for label in remove:
        pr.remove_from_labels(label)
    for label in add:
        pr.add_to_labels(label)


pr_body = (pr.body or "").replace("\r\n", "\n")
pr_author = pr.user.login
pr_labels = pr.labels

CL_INVALID = ":scroll: CL невалиден"
CL_VALID = ":scroll: CL валиден"

pr_is_mirror = pr.title.startswith("[MIRROR]")

has_valid_label = False
has_invalid_label = False
for label in pr_labels:
    print("Found label: ", label.name)
    if label.name == CL_VALID:
        has_valid_label = True
    if label.name == CL_INVALID:
        has_invalid_label = True

write_cl = {}
try:
    cl = CL_BODY.search(pr_body)
    cl_list = CL_SPLIT.findall(cl.group(3))
except AttributeError:
    print("No CL found!")

    # remove invalid, remove valid
    update_labels(
        remove=[CL_INVALID] if has_invalid_label else [],
    )
    update_labels(
        remove=[CL_VALID] if has_valid_label else [],
    )
    exit(0)

if cl.group(2) is not None:
    write_cl['author'] = cl.group(2).strip()
else:
    if pr_is_mirror:
        print("No author specified in mirror PR!")
        exit(0 if not CHECK_ONLY else 1)
    write_cl['author'] = pr_author

if not write_cl['author']:
    print("There are spaces or tabs instead of author username")

yaml = yaml.YAML(typ='safe',pure=True)
with open(Path.cwd().joinpath("tags.yml")) as file:
    tags = yaml.load(file)

write_cl['changes'] = []

has_invalid_tag = False
for k, v in cl_list:
    if k in tags['tags'].keys(): # Check to see if there are any valid tags, as determined by tags.yml
        v = v.rstrip()
        if v not in list(tags['defaults'].values()): # Check to see if the tags are associated with something that isn't the default text
            write_cl['changes'].append({tags['tags'][k]: v})
    else:
        print(f"Tag {k} is invalid!")
        has_invalid_tag = True

if has_invalid_tag:
    print("CL has invalid tags!")
    print("Valid tags are:")
    print(*tags['tags'].keys(), sep=", ")
    exit(0 if not CHECK_ONLY else 1)

if write_cl['changes']:
    print("CL OK!")
    # remove invalid, add valid
    update_labels(
        remove=[CL_INVALID] if has_invalid_label else [],
        add=[CL_VALID] if not has_valid_label else [],
    )
    exit(0)
else:
    print("No CL changes detected!")
    # add invalid, remove valid
    update_labels(
        remove=[CL_VALID] if has_valid_label else [],
        add=[CL_INVALID] if not has_invalid_label else [],
    )
    exit(0 if not CHECK_ONLY else 1)
