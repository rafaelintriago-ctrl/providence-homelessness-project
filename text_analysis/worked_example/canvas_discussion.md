# Discussion: Text Coding and the Providence Homelessness Project

For my Providence homelessness project, this exercise randomly selected 20 HUD
Federal Register documents from 2025. The variable was whether each title and
abstract explicitly mentioned rental assistance or publicly assisted rental
housing: 1 for a qualifying reference and 0 otherwise. This worked example
compares AI-assisted reference labels with a fixed dictionary; it still needs
independent manual validation.

The working expectation was that explicit program names would be easy to
identify, while generic administrative notices would offer less useful context.
The dictionary agreed with the reference coding on all 20 documents: accuracy,
precision, and recall were 100%, and F1 was 1.00. There were two positive cases,
18 negative cases, and no disagreements. However, simply coding every document
as 0 would have achieved 90% accuracy. With only two positive cases and a
reference coder who knew the dictionary design, the perfect scores are less
convincing than they first appear.

For example, the Rental Assistance Demonstration notice explicitly identifies
the topic in its title. The Stepped and Tiered Rent Demonstration notice is more
ambiguous: its short abstract is generic and does not establish the rental-support
context required by the codebook. Coding it 0 does not mean the underlying
program is irrelevant to housing policy. It shows how a narrow variable and
limited text can leave important context outside the analysis.

The takeaway is that agreement does not necessarily demonstrate policy
understanding. Automation could help screen potential sources for my project,
but assessing which policies Providence could use would still require full-text
review and evidence about local applicability. An LLM's ability to interpret
that broader context would need a separate test against independent human
judgments.
