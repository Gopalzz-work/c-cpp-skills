// SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
#ifndef PLATFORM_H
#define PLATFORM_H

#include "../verify.h"

/* All paths are caller-owned. Return false on system or capacity errors.
 * file_state: 1 regular file, 0 missing, -1 other or inaccessible. */
int file_state(const char *path);
bool canonical(Path out, const char *path);
bool workspace(Path out);
const char *setting(const char *key);
bool environment(const char *key, const char *value);
bool change_dir(const char *path);
bool launch(const Args *args, const char *log, unsigned seconds);
bool absolute(const char *path);
bool program(Path out, const char *name);
bool printable(const char *s);

#endif
