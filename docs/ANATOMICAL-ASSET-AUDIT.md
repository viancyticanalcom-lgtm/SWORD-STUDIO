# Anatomical asset audit

Audit date: 2026-12-05

## Decision summary

Do not bundle an asset solely because its metadata index says CC0. The file's own embedded license header and its upstream history must agree.

### Male genital assets

- **Adult Male Genitalia, XSuprem3X, asset 735**: the community metadata index labels it CC0, but the downloaded `.obj` and `.proxy` both contain an AGPL3 header attributed to MHteam. This is a direct license conflict. **Blocked from use** until the author or rights holder resolves the discrepancy in writing.
- **Adult Male Genitalia, wolgade, asset 86**: metadata labels it AGPL. **Not selected** for the current MIT application.
- **Simple penis, porky11, asset 1376**: metadata labels it CC0, but its `.proxy` file header says AGPL3. **Blocked** due to the same conflict.
- The official MakeHuman genital morph targets (length, circumference and testicle volume) are explicitly CC0, but they are vertex-delta files, not a complete genital mesh. They only work with a compatible base topology/proxy.

### Female genital assets

- **Adult Female Genitalia, wolgade, asset 85**: metadata labels it AGPL. **Not selected** for the current MIT application.
- **Female muscular with simplified genitals, asset 318**: metadata labels it CC0, but its own description says it models only the labia majora, is not anatomically correct and is not suitable for close-ups. **Rejected on quality grounds**.
- **Female generic with simplified genitals (fixed), asset 3396**: metadata and its proxy header label it CC0. Its description says it is based on wolgade's topology with a small correction to the labia. Because that history points back to the AGPL female proxy, the rights chain needs clarification before bundling. **Held for provenance review**.

## Verified reusable source material

- MakeHuman core base mesh, targets, modifiers, and core assets are CC0 under the project's asset license.
- Official genital morph target files in the MakeHuman repository explicitly state CC0.
- MakeHuman source code is AGPL, separate from the core graphical assets.

## Implementation rule

SWORD STUDIO will not ship the conflicting male proxies or the AGPL female proxy in its MIT source tree. The body system will keep anatomy as a first-class mesh/topology component, not a flat texture or a smooth placeholder. A compatible CC0 male and female solution must pass both file-header and provenance checks, then be topology-tested before it is integrated.

## Primary evidence

- MakeHuman license: https://www.makehumancommunity.org/about/license.html
- MakeHuman asset metadata index: https://files.makehumancommunity.org/sites/default/files/assets.json
- MakeHuman genital proxy FAQ: https://static.makehumancommunity.org/oldsite/faq/what_happened_to_the_special_assets_genitalia.html
- MakeHuman extra body parts guidance: https://makehumancommunity.org/assets/creatingassets/faq/how_can_i_create_extra_bodyparts.html
- MakeHuman official CC0 target example: https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/targets/genitals/penis-length-incr.target
- Developer discussion on original genital proxy and asset metadata: https://github.com/makehumancommunity/mpfb2/issues/462

