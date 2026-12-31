# frozen_string_literal: true
# rbs_inline: enabled

require 'fileutils'

module SpreenClean
  # Deletes files in a directory tree matching a glob pattern, with a dry-run
  # mode that prints what would be removed without touching the filesystem.
  class Application
    class InvalidModeError < StandardError; end
    class RootDirnameError < StandardError; end
    class InvalidPatternError < StandardError; end

    # A `..` part, on its own or inside of braces.
    PARENT = %r{(?:\A|[/\\{,])\.\.(?:[/\\},]|\z)} #: Regexp

    # @rbs dirname: String
    # @rbs pattern: String
    # @rbs mode: String
    # @rbs io: IO
    # @rbs return: void
    def self.run(dirname: '.', pattern: '*', mode: 'd', io: $stdout)
      instance = new(dirname:, pattern:, mode:, io:)
      instance.validate_mode!
      instance.validate_dirname!
      instance.validate_pattern!
      instance.run
    end

    # @rbs dirname: String
    # @rbs pattern: String
    # @rbs mode: String
    # @rbs io: IO
    # @rbs return: void
    def initialize(dirname: '.', pattern: '*', mode: 'd', io: $stdout)
      @dirname = dirname
      @pattern = pattern
      @mode    = mode
      @io      = io
    end

    # @rbs return: void
    def validate_mode!
      case mode
      when 'd', 'e'
        nil
      else
        raise InvalidModeError, "#{mode} is invalid mode. Provide either `d`(default) or `e`."
      end
    end

    # Refuses filesystem roots (`/`, `C:/`, ...) so a stray `file-clean` can
    # never sweep an entire drive.
    # @rbs return: void
    def validate_dirname!
      return unless File.dirname(absolute_dirname) == absolute_dirname

      raise RootDirnameError, "#{absolute_dirname} is a filesystem root. Provide a narrower dirname."
    end

    # Refuses patterns that reach the dirname itself or anything outside of it,
    # such as an empty one or `..`.
    # @rbs return: void
    def validate_pattern!
      return if !pattern.match?(PARENT) && files.all? { |file| below_dirname?(file) }

      raise InvalidPatternError,
            "`#{pattern}` matches more than what is below #{absolute_dirname}. Provide a narrower pattern."
    end

    # Matched lazily so validation can refuse a dirname before any globbing happens.
    # @rbs return: Array[String]
    def files
      @files ||= Dir.glob(File.join(dirname, '**', pattern))
    end

    # @rbs return: void
    def run
      output "Target dirname is #{absolute_dirname}"
      return announce_empty if files.empty?

      announce_start
      clean_files
      announce_finish
    end

    private

    attr_reader :dirname #: String
    attr_reader :pattern #: String
    attr_reader :mode #: String
    attr_reader :io #: IO

    # @rbs return: String
    def absolute_dirname
      @absolute_dirname ||= File.absolute_path(dirname)
    end

    # @rbs file: String
    # @rbs return: bool
    def below_dirname?(file)
      File.absolute_path(file).start_with?("#{absolute_dirname}/")
    end

    # @rbs return: void
    def announce_empty
      output "========== [#{exec_mode}] No #{pattern} Remains =========="
    end

    # @rbs return: void
    def announce_start
      output "========== [#{exec_mode}] Total File Count to Clean: #{files.length} =========="
      output "========== [#{exec_mode}] Start Cleaning #{pattern} =========="
    end

    # @rbs return: void
    def clean_files
      files.each { |file| output "========== [#{exec_mode}] Cleaning #{file} ==========" }
      # With its trailing slash, a link would lead to the directory it points at.
      FileUtils.rm_rf(files.map { |file| file.chomp('/') }) if mode == 'e'
    end

    # @rbs return: void
    def announce_finish
      output "========== [#{exec_mode}] Cleaned #{pattern} =========="
      output "========== [#{exec_mode}] Total Cleaned File Count: #{files.length} =========="
    end

    # @rbs return: String
    def exec_mode
      @exec_mode ||= mode == 'e' ? 'EXECUTION' : 'DRY RUN'
    end

    # @rbs message: String
    # @rbs return: void
    def output(message)
      io.puts message
    end
  end
end
