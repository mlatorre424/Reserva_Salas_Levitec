const FooterComponent = () => {
  return (
    <footer className="fixed bottom-0 left-0 w-full bg-transparent shadow-none z-50">
      <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
        <span className="text-gray-500 font-medium">© Copyright 2025</span>

        <nav className="flex items-center gap-4">
          {/* Enlaces */}
          <a
            href="https://www.linkedin.com/in/mariolatorreguillera/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-600 hover:text-[#009688]"
          >
            Linkendin
          </a>
        </nav>
      </div>
    </footer>
  );
};

export default FooterComponent;
