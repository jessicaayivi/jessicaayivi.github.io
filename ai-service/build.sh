#!/usr/bin/env bash
# Joins the calculations and the service into dist.js, the one file to deploy: comments and indentation removed, instructions on one line.
cd "$(dirname "$0")" && cat ../assets/copilot-engine.js worker.js | perl -0pe '
s#/\*.*?\*/\n?##gs; s#^\s*//.*\n##gm; s#(?<=[;{]) // .*$##gm;
s#(const SYSTEM = `)(.*?)`#my($a,$b)=($1,$2); $b =~ s/\n/\\n/g; "$a$b`"#gse;
s#^[ \t]+##gm; s#\n{2,}#\n#g; s#\A\n##;' > dist.js
