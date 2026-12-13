// SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
#include "verify.h"
#include "platform/platform.h"
#include <string.h>

static bool allowed(const Json *j, size_t id, const char *keys)
{
    if (!id || j->token[id].kind != '{') {
        return false;
    }
    for (size_t i = id + 1U; i < j->token[id].next; i = j->token[i + 1U].next) {
        const char *key = string_at(j, i);
        if (!key || !*key || strchr(key, ' ')) {
            return false;
        }
        const char *found = strstr(keys, key);
        if (!found || found == keys || found[-1] != ' ' || found[strlen(key)] != ' ') {
            return false;
        }
    }
    return true;
}

static bool limit(const Json *j, size_t id, unsigned min, unsigned max, unsigned *value)
{
    return (bool)(!id || (number(j, id, value, max) && *value >= min));
}

static bool identifier(const char *s, const char *extra)
{
    const char alnum[] = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_";
    if (!s || !*s || !strchr(alnum, *s)) {
        return false;
    }
    for (size_t i = 1; i < CAP; ++i) {
        if (!s[i]) {
            return true;
        }
        if (!strchr(alnum, s[i]) && !strchr(extra, s[i])) {
            return false;
        }
    }
    return false;
}

static bool local(Path out, const char *s)
{
    return (bool)(s && *s && !strchr("-/ @", *s) && !strpbrk(s, "\\:;\"")
        && !strstr(s, "..") && printable(s) && copy(out, CAP, s));
}

static bool fqbn(Path out, const char *s)
{
    if (!identifier(s, ".,=:+-")) {
        return false;
    }
    size_t separators = 0;
    for (size_t i = 0; i < CAP && s[i]; ++i) {
        if (s[i] != ':') {
            continue;
        }
        if (i + 1U >= CAP || !s[i + 1U] || s[i + 1U] == ':') {
            return false;
        }
        ++separators;
    }
    return (bool)(separators >= 2 && separators <= 3 && copy(out, CAP, s));
}

static bool boards(const Json *j, Config *c, size_t id, const char *root)
{
    if (!id || j->token[id].kind != '[') {
        return (bool)(!id);
    }
    for (size_t i = id + 1U; i < j->token[id].next; i = j->token[i].next) {
        if (c->nboards >= BOARDS || !allowed(j, i, " fqbn sketch flash ram ")) {
            return false;
        }
        Board *b = &c->boards[c->nboards++];
        if (!local(b->sketch, string_at(j, field(j, i, "sketch")))
            || !fqbn(b->fqbn, string_at(j, field(j, i, "fqbn")))
            || !limit(j, field(j, i, "flash"), 1, 2147483647U, &b->flash)
            || !limit(j, field(j, i, "ram"), 1, 2147483647U, &b->ram)
            || !copy(b->root, CAP, root)) {
            return false;
        }
    }
    return true;
}

static bool coverage(const Json *j, Config *c, size_t id)
{
    if (!allowed(j, id, " binaries minLines ")) {
        return false;
    }
    size_t list = field(j, id, "binaries");
    if (j->token[list].kind != '[') {
        return false;
    }
    for (size_t i = list + 1U; i < j->token[list].next; i = j->token[i].next) {
        if (c->count >= OBJECTS || !local(c->objects[c->count], string_at(j, i))) {
            return false;
        }
        ++c->count;
    }
    return (bool)(c->count && limit(j, field(j, id, "minLines"), 0, 100, &c->minimum));
}

static bool fuzz(const Json *j, Config *c, size_t id)
{
    const char *target = string_at(j, field(j, id, "target"));
    c->runs = 1000;
    return (bool)(allowed(j, id, " target binary runs ") && identifier(target, ".+-")
        && copy(c->target, CAP, target)
        && local(c->binary, string_at(j, field(j, id, "binary")))
        && limit(j, field(j, id, "runs"), 1, 1000000, &c->runs));
}

static bool options(const Json *j, Config *c)
{
    size_t preset = field(j, 1, "preset");
    size_t threaded = field(j, 1, "threaded");
    size_t complexity = field(j, 1, "complexity");
    size_t cov = field(j, 1, "coverage");
    size_t f = field(j, 1, "fuzz");
    if (!*c->host && (preset || threaded || complexity || cov || f)) {
        return false;
    }
    const char *name = string_at(j, preset);
    c->threaded = j->token[threaded].kind == 't';
    return (bool)((!preset || (identifier(name, ".+-") && copy(c->preset, CAP, name)))
        && (!threaded || c->threaded || j->token[threaded].kind == 'f')
        && limit(j, complexity, 1, 1000, &c->complexity)
        && (!cov || coverage(j, c, cov)) && (!f || fuzz(j, c, f)));
}

bool settings(Run *r)
{
    if (!r || !*r->root) {
        return false;
    }
    Json *j = &r->json;
    int state = file_state(".c-cpp.json");
    if (state < 0 || (state && !load_text(j, ".c-cpp.json"))) {
        return false;
    }
    if (!state && !copy(j->text, MAX_INPUT_BYTES, "{}")) {
        return false;
    }
    if (!decode(j) || !allowed(j, 1, " host preset threaded coverage fuzz boards complexity ")) {
        return false;
    }
    size_t id = field(j, 1, "host");
    int project = file_state("CMakeLists.txt");
    if (!id && project < 0) {
        return false;
    }
    if (id && j->token[id].kind != 'f' && !local(r->cfg.host, string_at(j, id))) {
        return false;
    }
    if (!id && project && !copy(r->cfg.host, CAP, ".")) {
        return false;
    }
    return (bool)(options(j, &r->cfg) && boards(j, &r->cfg, field(j, 1, "boards"), r->root));
}
