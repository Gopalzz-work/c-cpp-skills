#include <thread>

int main() {
  int result = 0;
  std::thread worker([&result] { result = 42; });
  worker.join();
  return result == 42 ? 0 : 1;
}
