# C/C++ project checks

A project can contain code from several owners. Ownership determines where the coding rules apply.

## Language

**Project-owned code**:
Source and headers that the project team maintains. This includes tests and the team's integration code.
_Avoid_: Everything in the project folder

**Excluded code**:
Dependencies, generated output and other code outside the project's coding rules. A build can still use excluded code.

**Project preset**:
The desktop, Arduino or combined rules selected for a project.
